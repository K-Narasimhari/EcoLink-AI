import asyncio
import logging
import os
import re
import uuid
from contextlib import asynccontextmanager
from io import BytesIO
from pathlib import Path
from typing import Any, Literal

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from google import genai
from google.genai import errors, types
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field, field_validator

try:
    from . import auth, database, hotspots
except ImportError:
    import auth
    import database
    import hotspots

# Load environment variables securely from backend/.env if present
env_path = Path(__file__).resolve().parent / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

if not logging.getLogger().handlers:
    logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def _sanitize_log_message(raw_message: Any) -> str:
    text = str(raw_message or "").strip()
    if not text:
        return "No detail provided"
    text = re.sub(r"AIza[0-9A-Za-z\-_]{10,}", "[REDACTED_API_KEY]", text)
    text = re.sub(r"(?i)(key|api_key|token|authorization)=([^\s&\"']+)", r"\1=[REDACTED]", text)
    text = re.sub(r"(?i)bearer\s+[A-Za-z0-9\-._~+/]+=*", "Bearer [REDACTED]", text)
    return text[:500]

MAX_FILE_SIZE = 8 * 1024 * 1024  # 8 MB
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/pjpeg",
    "image/x-png",
    "application/octet-stream",
}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}
FORMAT_TO_EXT = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}

DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"
GEMINI_TIMEOUT_SECONDS = float(os.getenv("GEMINI_TIMEOUT_SECONDS", "25"))

WasteCategory = Literal[
    "plastic",
    "paper",
    "glass",
    "metal",
    "organic",
    "electronic",
    "textile",
    "construction",
    "hazardous",
    "mixed",
    "unknown",
]

FrontendCategory = Literal[
    "Plastic",
    "E-Waste",
    "Mixed Waste",
    "Organic Waste",
    "Construction Waste",
    "Other",
]

IncidentPriority = Literal["Low", "Medium", "High", "Critical"]
IncidentStatus = Literal[
    "Reported",
    "Under Verification",
    "Verified",
    "Cleanup In Progress",
    "Resolved",
]


class WasteAnalysisResult(BaseModel):
    category: WasteCategory = Field(
        description="Primary waste category: plastic, paper, glass, metal, organic, electronic, textile, construction, hazardous, mixed, or unknown."
    )
    item: str = Field(
        description="Identifiable waste materials or items visible in the image (e.g., 'plastic bottles and packaging', 'discarded electronics')."
    )
    accumulation_type: Literal["individual_item", "accumulated_waste", "unclear"] = Field(
        description="Whether the image shows an individual waste item, accumulated waste/piles, or is unclear."
    )
    environmental_concerns: str = Field(
        description="Possible environmental, safety, or disposal concerns observable from the image without claiming legal proof of illegal dumping."
    )
    is_recyclable: bool = Field(
        description="Whether the primary identified material is generally recyclable."
    )
    is_compostable: bool = Field(
        description="Whether the primary identified material is compostable."
    )
    requires_special_disposal: bool = Field(
        description="Whether the waste requires special handling (e.g., e-waste, hazardous facility, construction debris)."
    )
    suggested_disposal_method: str = Field(
        description="Actionable, practical disposal or municipal handling recommendation."
    )
    confidence: float | None = Field(
        default=None,
        ge=0.0,
        le=1.0,
        description="Model confidence between 0.0 and 1.0 when meaningfully supported, or null if uncertain.",
    )
    uncertainty_note: str | None = Field(
        default=None,
        description="Explanation if the image is blurry, dark, obstructed, or ambiguous.",
    )
    disclaimer: str = Field(
        default="AI observation only — requires human/municipal verification before formal enforcement.",
        description="Distinguishes AI observations from verified municipal findings.",
    )


class IncidentCreateRequest(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10, max_length=3000)
    category: FrontendCategory
    priority: IncidentPriority = "Medium"
    locationName: str = Field(min_length=2, max_length=250)
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    gpsAccuracyMeters: float | None = Field(default=None, ge=0.0)
    locationSource: Literal["gps", "manual", "map_pin"] = "manual"
    zoneName: str | None = Field(default=None, max_length=120)
    reportedAt: str | None = None
    imageUrl: str | None = Field(default=None, max_length=1000)
    reporterName: str | None = Field(default=None, max_length=120)
    reporterContact: str | None = Field(default=None, max_length=160)
    reporterRole: str | None = Field(default=None, max_length=80)
    reportingMode: Literal["ai", "direct"] = "direct"
    aiAnalysis: dict[str, Any] | None = None

    @field_validator("imageUrl")
    @classmethod
    def reject_inline_base64(cls, value: str | None) -> str | None:
        if value and value.startswith("data:image/"):
            raise ValueError(
                "Inline Base64 images are not accepted. Upload the image via /api/v1/uploads first."
            )
        return value


class StatusUpdateRequest(BaseModel):
    status: IncidentStatus
    notes: str | None = Field(default=None, max_length=1000)
    actor: str | None = Field(default=None, max_length=120)
    role: str | None = Field(default=None, max_length=80)


class VerificationChecklist(BaseModel):
    photoReviewed: bool
    locationConfirmed: bool
    wasteCategoryConfirmed: bool
    safetyHazardsAssessed: bool
    disposalFacilityDesignated: bool


class VerifyIncidentRequest(BaseModel):
    checklist: VerificationChecklist
    notes: str | None = Field(default=None, max_length=1000)
    actor: str | None = Field(default=None, max_length=120)
    role: str | None = Field(default=None, max_length=80)


class CleanupEvidenceRequest(BaseModel):
    afterPhotoUrl: str | None = Field(default=None, max_length=1000)
    contractorOrCrew: str = Field(min_length=1, max_length=160)
    disposalMethod: str = Field(min_length=1, max_length=240)
    completedAt: str | None = None
    resolve: bool = False
    reviewerComments: str | None = Field(default=None, max_length=1000)
    actor: str | None = Field(default=None, max_length=120)
    role: str | None = Field(default=None, max_length=80)

    @field_validator("afterPhotoUrl")
    @classmethod
    def reject_inline_base64(cls, value: str | None) -> str | None:
        if value and value.startswith("data:image/"):
            raise ValueError(
                "Inline Base64 images are not accepted. Upload the image via /api/v1/uploads first."
            )
        return value


class RegisterRequest(BaseModel):
    fullName: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=160)
    password: str = Field(min_length=1, max_length=128)
    rememberMe: bool = False


class ChangePasswordRequest(BaseModel):
    currentPassword: str = Field(min_length=1, max_length=128)
    newPassword: str = Field(min_length=8, max_length=128)


class AdminCreateOfficerRequest(BaseModel):
    fullName: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=160)
    temporaryPassword: str = Field(min_length=8, max_length=128)


class AdminUserStatusRequest(BaseModel):
    isActive: bool


class AdminResetPasswordRequest(BaseModel):
    temporaryPassword: str = Field(min_length=8, max_length=128)


FollowUpRequestType = Literal["delay_escalation", "incomplete_cleanup"]
FollowUpStatus = Literal[
    "Pending",
    "Under Review",
    "Action Required",
    "Resolved",
    "Closed",
]


class FollowUpCreateRequest(BaseModel):
    incidentId: str = Field(min_length=3, max_length=64)
    requestType: FollowUpRequestType
    reason: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    evidencePath: str | None = Field(default=None, max_length=1000)

    @field_validator("evidencePath")
    @classmethod
    def reject_inline_base64(cls, value: str | None) -> str | None:
        if value and value.startswith("data:image/"):
            raise ValueError(
                "Inline Base64 images are not accepted. Upload evidence via /api/v1/uploads first."
            )
        return value


class FollowUpUpdateRequest(BaseModel):
    status: FollowUpStatus
    officerResponse: str | None = Field(default=None, max_length=2000)


CLASSIFICATION_PROMPT = (
    "You are an AI waste-assessment assistant for the EcoLink AI municipal waste intelligence platform.\n"
    "Analyze the uploaded photograph carefully and objectively:\n"
    "1. category: choose one of plastic, paper, glass, metal, organic, electronic, textile, construction, hazardous, mixed, or unknown.\n"
    "2. item: describe the identifiable waste materials or objects visible.\n"
    "3. accumulation_type: 'individual_item' if it is a single/isolated item, 'accumulated_waste' if multiple items or a waste pile are visible, or 'unclear' if uncertain.\n"
    "4. environmental_concerns: note realistic environmental, drainage, vector, or safety concerns (e.g., potential leaching, sharp debris, waterway blockage). NEVER claim the image proves illegal dumping.\n"
    "5. is_recyclable, is_compostable, requires_special_disposal: booleans based on the visible material.\n"
    "6. suggested_disposal_method: clear, practical disposal or municipal handling steps.\n"
    "7. confidence: float 0.0-1.0 only if reasonably supported, otherwise null.\n"
    "8. uncertainty_note: if the image is blurry, dark, cropped, or does not clearly show waste, set category to 'unknown', accumulation_type to 'unclear', and explain what is unclear.\n"
    "9. disclaimer: state that this is an AI observation requiring human/municipal verification."
)


def _get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "")
    if raw.strip():
        return [origin.strip() for origin in raw.split(",") if origin.strip()]
    return [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ]


def _get_gemini_model() -> str:
    return os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip() or DEFAULT_GEMINI_MODEL


def get_gemini_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_new_api_key_here":
        raise HTTPException(
            status_code=503,
            detail="Gemini API is not configured on the server. Set GEMINI_API_KEY in backend/.env.",
        )
    return genai.Client(api_key=api_key)


async def _validate_and_read_image(file: UploadFile) -> tuple[bytes, str, str]:
    ext = Path(file.filename or "").suffix.lower()
    content_type = (file.content_type or "").lower()

    if content_type and content_type not in ALLOWED_CONTENT_TYPES and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPEG, JPG, PNG, or WebP image.",
        )

    contents = await file.read(MAX_FILE_SIZE + 1)
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image must be 8 MB or smaller.",
        )
    if not contents:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image file is empty.",
        )

    try:
        image = Image.open(BytesIO(contents))
        image.verify()
        if image.format not in ALLOWED_IMAGE_FORMATS:
            raise HTTPException(
                status_code=400,
                detail="Unsupported image format. Please upload a JPEG, PNG, or WebP image.",
            )
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid or readable image.",
        )

    fmt = image.format
    mime_type = "image/jpeg" if fmt == "JPEG" else f"image/{fmt.lower()}"
    safe_ext = FORMAT_TO_EXT[fmt]
    return contents, mime_type, safe_ext


async def analyze_with_gemini(contents: bytes, mime_type: str) -> WasteAnalysisResult:
    client = get_gemini_client()
    model_name = _get_gemini_model()
    image_part = types.Part.from_bytes(data=contents, mime_type=mime_type)

    try:
        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model=model_name,
                contents=[image_part, CLASSIFICATION_PROMPT],
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=WasteAnalysisResult,
                    temperature=0.1,
                ),
            ),
            timeout=GEMINI_TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=504,
            detail="Gemini AI analysis timed out. You can still submit your report using Direct Image Upload.",
        )
    except errors.APIError as exc:
        status_code = getattr(exc, "code", None)
        sanitized_msg = _sanitize_log_message(getattr(exc, "message", None) or str(exc))
        logger.error(
            "Gemini APIError (%s) status_code=%s message=%s",
            type(exc).__name__,
            status_code,
            sanitized_msg,
        )
        if status_code == 400:
            raise HTTPException(
                status_code=400,
                detail="Gemini AI could not process the uploaded image request.",
            )
        if status_code in {401, 403}:
            raise HTTPException(
                status_code=502,
                detail="Gemini API authentication failed. Please check server API key configuration.",
            )
        if status_code == 429:
            raise HTTPException(
                status_code=429,
                detail="Gemini API rate limit exceeded. Please wait a moment or use Direct Image Upload.",
            )
        raise HTTPException(
            status_code=502,
            detail="Failed to communicate with Gemini AI service.",
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(
            "Unexpected Gemini error (%s): %s",
            type(exc).__name__,
            _sanitize_log_message(str(exc)),
        )
        raise HTTPException(
            status_code=502,
            detail="Unexpected error communicating with Gemini AI service.",
        )

    analysis: WasteAnalysisResult | None = None
    if getattr(response, "parsed", None) and isinstance(response.parsed, WasteAnalysisResult):
        analysis = response.parsed
    elif getattr(response, "text", None):
        try:
            analysis = WasteAnalysisResult.model_validate_json(response.text)
        except Exception:
            analysis = None

    if analysis is None:
        raise HTTPException(
            status_code=502,
            detail="Gemini AI returned an invalid or unparseable response.",
        )
    return analysis


@asynccontextmanager
async def lifespan(_app: FastAPI):
    database.init_db()
    yield


app = FastAPI(
    title="EcoLink AI API",
    description="Backend API for waste reporting, Gemini AI waste image analysis, persistent storage, and hotspot monitoring",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

database.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(database.UPLOADS_DIR)), name="uploads")


@app.get("/")
def home():
    key_configured = bool(
        os.getenv("GEMINI_API_KEY", "").strip()
        and os.getenv("GEMINI_API_KEY", "").strip() != "your_new_api_key_here"
    )
    return {
        "message": "Welcome to EcoLink AI API",
        "status": "running",
        "ai_provider": "gemini",
        "model": _get_gemini_model(),
        "gemini_configured": key_configured,
    }


@app.get("/health")
def health_check():
    key_configured = bool(
        os.getenv("GEMINI_API_KEY", "").strip()
        and os.getenv("GEMINI_API_KEY", "").strip() != "your_new_api_key_here"
    )
    return {
        "status": "healthy",
        "service": "EcoLink AI Backend",
        "ai_provider": "gemini",
        "model": _get_gemini_model(),
        "gemini_configured": key_configured,
        "database": "sqlite",
    }


# --- Authentication Endpoints ---


@app.post("/api/v1/auth/register", status_code=201)
def register_resident(payload: RegisterRequest):
    normalized_email = auth.validate_email_format(payload.email)
    auth.validate_password_strength(payload.password)

    if database.get_user_by_email(normalized_email):
        raise HTTPException(
            status_code=409,
            detail="An account with this email address already exists.",
        )

    pw_hash = auth.hash_password(payload.password)
    # Public registration always creates a Resident account
    user = database.create_user(
        full_name=payload.fullName,
        email=normalized_email,
        password_hash=pw_hash,
        role="resident",
        must_change_password=False,
    )
    return {"user": user, "message": "Resident account created successfully."}


@app.post("/api/v1/auth/login")
def login(payload: LoginRequest, response: Response):
    normalized_email = payload.email.strip().lower()
    user_row = database.get_user_by_email(normalized_email)
    if not user_row or not auth.verify_password(
        payload.password, user_row["password_hash"]
    ):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if not bool(user_row["is_active"]):
        raise HTTPException(
            status_code=403,
            detail="This account has been deactivated. Contact an administrator.",
        )

    session_id, csrf_token, max_age = auth.create_user_session(
        user_row["id"], remember_me=payload.rememberMe
    )
    auth.set_session_cookies(response, session_id, csrf_token, max_age)
    return {
        "user": database.row_to_user(user_row),
        "csrfToken": csrf_token,
    }


@app.post("/api/v1/auth/logout")
def logout(request: Request, response: Response):
    session_id = request.cookies.get(auth.SESSION_COOKIE_NAME)
    if session_id:
        database.revoke_session(session_id)
    auth.clear_session_cookies(response)
    return {"status": "logged_out"}


@app.get("/api/v1/auth/me")
def get_me(session_data: dict[str, Any] = Depends(auth.get_current_session)):
    return {
        "user": session_data["user"],
        "csrfToken": session_data["csrfToken"],
    }


@app.post("/api/v1/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    user_row = database.get_user_row_by_id(current_user["id"])
    if not user_row or not auth.verify_password(
        payload.currentPassword, user_row["password_hash"]
    ):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    auth.validate_password_strength(payload.newPassword)
    new_hash = auth.hash_password(payload.newPassword)
    updated = database.update_user_password(
        current_user["id"], new_hash, must_change_password=False
    )
    return {"user": updated, "message": "Password updated successfully."}


# --- Admin User Management Endpoints ---


@app.get("/api/v1/admin/users")
def admin_list_users(
    search: str | None = Query(default=None),
    _admin: dict[str, Any] = Depends(auth.require_roles("admin")),
):
    users = database.list_users(search=search)
    return {"users": users, "count": len(users)}


@app.post("/api/v1/admin/users", status_code=201)
def admin_create_officer(
    payload: AdminCreateOfficerRequest,
    _admin: dict[str, Any] = Depends(auth.require_roles("admin")),
):
    normalized_email = auth.validate_email_format(payload.email)
    auth.validate_password_strength(payload.temporaryPassword)

    if database.get_user_by_email(normalized_email):
        raise HTTPException(
            status_code=409,
            detail="An account with this email address already exists.",
        )

    pw_hash = auth.hash_password(payload.temporaryPassword)
    # Admin endpoint creates Municipal Officer accounts only (never Admin)
    officer = database.create_user(
        full_name=payload.fullName,
        email=normalized_email,
        password_hash=pw_hash,
        role="officer",
        must_change_password=True,
    )
    return {"user": officer}


@app.patch("/api/v1/admin/users/{user_id}/status")
def admin_update_user_status(
    user_id: str,
    payload: AdminUserStatusRequest,
    admin_user: dict[str, Any] = Depends(auth.require_roles("admin")),
):
    if user_id == admin_user["id"] and not payload.isActive:
        raise HTTPException(
            status_code=400,
            detail="Administrators cannot deactivate their own account.",
        )
    updated = database.update_user_active_status(user_id, payload.isActive)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"user": updated}


@app.post("/api/v1/admin/users/{user_id}/reset-password")
def admin_reset_user_password(
    user_id: str,
    payload: AdminResetPasswordRequest,
    _admin: dict[str, Any] = Depends(auth.require_roles("admin")),
):
    auth.validate_password_strength(payload.temporaryPassword)
    new_hash = auth.hash_password(payload.temporaryPassword)
    updated = database.update_user_password(
        user_id, new_hash, must_change_password=True
    )
    if not updated:
        raise HTTPException(status_code=404, detail="User not found.")
    database.revoke_user_sessions(user_id)
    return {"user": updated, "message": "Temporary password set."}


# --- Protected Waste Analysis, Uploads, Incidents, Hotspots & Analytics ---


@app.post("/api/v1/analyze-waste")
async def analyze_waste(
    file: UploadFile = File(...),
    _user: dict[str, Any] = Depends(auth.get_current_user),
):
    contents, mime_type, _ = await _validate_and_read_image(file)
    analysis = await analyze_with_gemini(contents, mime_type)
    analysis_data = analysis.model_dump()

    return {
        "status": "success",
        "filename": file.filename,
        "ai_provider": "gemini",
        "model": _get_gemini_model(),
        "message": f"Identified as {analysis.item} ({analysis.category}). {analysis.suggested_disposal_method}",
        **analysis_data,
        "analysis": analysis_data,
    }


@app.post("/api/v1/uploads")
async def upload_image(
    file: UploadFile = File(...),
    _user: dict[str, Any] = Depends(auth.get_current_user),
):
    contents, mime_type, safe_ext = await _validate_and_read_image(file)
    database.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{safe_ext}"
    dest_path = database.UPLOADS_DIR / stored_name
    dest_path.write_bytes(contents)

    return {
        "status": "success",
        "filename": stored_name,
        "originalFilename": file.filename,
        "contentType": mime_type,
        "sizeBytes": len(contents),
        "url": f"/uploads/{stored_name}",
    }


@app.get("/api/v1/incidents")
def list_incidents(
    include_demo: bool = Query(default=False),
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    if current_user["role"] == "resident":
        items = database.list_incidents(
            include_demo=include_demo, reporter_user_id=current_user["id"]
        )
    else:
        items = database.list_incidents(include_demo=include_demo)
    return {"incidents": items, "count": len(items)}


@app.post("/api/v1/incidents", status_code=201)
def create_incident(
    payload: IncidentCreateRequest,
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    duplicate = database.find_recent_duplicate(
        title=payload.title,
        latitude=payload.latitude,
        longitude=payload.longitude,
        window_seconds=30,
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f"Duplicate report detected ({duplicate['id']}). Please wait before resubmitting the same incident.",
        )

    data = payload.model_dump()
    data["reporterUserId"] = current_user["id"]
    data["reporterName"] = current_user["fullName"]
    data["reporterContact"] = current_user["email"]
    data["reporterRole"] = current_user["role"]
    created = database.create_incident(data)
    return {"incident": created}


@app.get("/api/v1/incidents/{incident_id}")
def get_incident(
    incident_id: str,
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    item = database.get_incident(incident_id)
    if not item:
        raise HTTPException(status_code=404, detail="Incident not found.")
    if (
        current_user["role"] == "resident"
        and item.get("reporterUserId") != current_user["id"]
    ):
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to view this incident.",
        )
    return {"incident": item}


@app.patch("/api/v1/incidents/{incident_id}/status")
def update_incident_status(
    incident_id: str,
    payload: StatusUpdateRequest,
    officer_user: dict[str, Any] = Depends(auth.require_roles("officer", "admin")),
):
    updated = database.update_incident_status(
        incident_id=incident_id,
        new_status=payload.status,
        actor=officer_user["fullName"],
        role=officer_user["role"],
        notes=payload.notes,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Incident not found.")
    return {"incident": updated}


@app.post("/api/v1/incidents/{incident_id}/verify")
def verify_incident(
    incident_id: str,
    payload: VerifyIncidentRequest,
    officer_user: dict[str, Any] = Depends(auth.require_roles("officer", "admin")),
):
    checklist_dict = payload.checklist.model_dump()
    if not all(checklist_dict.values()):
        raise HTTPException(
            status_code=400,
            detail="All 5 verification protocol checks must be confirmed before verifying an incident.",
        )

    updated = database.verify_incident(
        incident_id=incident_id,
        evidence={"checklist": checklist_dict, "notes": payload.notes},
        actor=officer_user["fullName"],
        role=officer_user["role"],
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Incident not found.")
    return {"incident": updated}


@app.post("/api/v1/incidents/{incident_id}/cleanup-evidence")
def submit_cleanup_evidence(
    incident_id: str,
    payload: CleanupEvidenceRequest,
    officer_user: dict[str, Any] = Depends(auth.require_roles("officer", "admin")),
):
    updated = database.submit_cleanup_evidence(
        incident_id=incident_id,
        evidence={
            "afterPhotoUrl": payload.afterPhotoUrl,
            "contractorOrCrew": payload.contractorOrCrew,
            "disposalMethod": payload.disposalMethod,
            "completedAt": payload.completedAt,
        },
        actor=officer_user["fullName"],
        role=officer_user["role"],
        resolve=payload.resolve,
        reviewer_comments=payload.reviewerComments,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Incident not found.")
    return {"incident": updated}


@app.get("/api/v1/hotspots")
def get_hotspots(
    radius_meters: float = Query(default=250.0, ge=50.0, le=5000.0),
    min_reports: int = Query(default=2, ge=2, le=50),
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    if current_user["role"] == "resident":
        real_incidents = database.list_incidents(
            include_demo=False, reporter_user_id=current_user["id"]
        )
    else:
        real_incidents = database.list_incidents(include_demo=False)
    computed = hotspots.compute_hotspots(
        real_incidents, radius_meters=radius_meters, min_reports=min_reports
    )
    return {
        "hotspots": computed,
        "count": len(computed),
        "radiusMeters": radius_meters,
        "minReports": min_reports,
        "sourceIncidentCount": len(real_incidents),
    }


@app.get("/api/v1/analytics")
def get_analytics(
    radius_meters: float = Query(default=250.0, ge=50.0, le=5000.0),
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    if current_user["role"] == "resident":
        real_incidents = database.list_incidents(
            include_demo=False, reporter_user_id=current_user["id"]
        )
    else:
        real_incidents = database.list_incidents(include_demo=False)
    computed_hotspots = hotspots.compute_hotspots(
        real_incidents, radius_meters=radius_meters, min_reports=2
    )
    summary = hotspots.compute_analytics(real_incidents, computed_hotspots)
    return {"analytics": summary, "hotspots": computed_hotspots}


# --- Resident Follow-Up & Delay Escalation Endpoints ---


@app.post("/api/v1/follow-ups", status_code=201)
def create_follow_up(
    payload: FollowUpCreateRequest,
    resident_user: dict[str, Any] = Depends(auth.require_roles("resident")),
):
    incident = database.get_incident(payload.incidentId)
    if not incident or incident.get("isDemoData"):
        raise HTTPException(status_code=404, detail="Incident not found.")

    if incident.get("reporterUserId") != resident_user["id"]:
        raise HTTPException(
            status_code=403,
            detail="You can only submit follow-up requests for your own waste reports.",
        )

    if (
        payload.requestType == "incomplete_cleanup"
        and incident.get("status") != "Resolved"
    ):
        raise HTTPException(
            status_code=400,
            detail="Incomplete cleanup can only be reported after an incident has been marked Resolved.",
        )

    existing_active = database.find_active_follow_up_request(
        incident_id=payload.incidentId,
        request_type=payload.requestType,
    )
    if existing_active:
        raise HTTPException(
            status_code=409,
            detail=f"An active follow-up request ({existing_active['id']}) already exists for this incident.",
        )

    created = database.create_follow_up_request(
        incident_id=payload.incidentId,
        resident_user_id=resident_user["id"],
        request_type=payload.requestType,
        reason=payload.reason,
        description=payload.description,
        evidence_path=payload.evidencePath,
    )
    return {"followUp": created}


@app.get("/api/v1/follow-ups")
def list_follow_ups(
    status: str | None = Query(default=None),
    incident_id: str | None = Query(default=None),
    request_type: str | None = Query(default=None),
    date_from: str | None = Query(default=None),
    date_to: str | None = Query(default=None),
    current_user: dict[str, Any] = Depends(auth.get_current_user),
):
    resident_filter = (
        current_user["id"] if current_user["role"] == "resident" else None
    )
    items = database.list_follow_up_requests(
        resident_user_id=resident_filter,
        status=status,
        incident_id=incident_id,
        request_type=request_type,
        date_from=date_from,
        date_to=date_to,
    )
    pending_count = sum(1 for i in items if i["status"] == "Pending")
    under_review_count = sum(1 for i in items if i["status"] == "Under Review")
    action_required_count = sum(1 for i in items if i["status"] == "Action Required")
    resolved_count = sum(1 for i in items if i["status"] == "Resolved")
    closed_count = sum(1 for i in items if i["status"] == "Closed")
    unresolved_count = sum(
        1 for i in items if i["status"] not in {"Resolved", "Closed"}
    )

    return {
        "followUps": items,
        "count": len(items),
        "summary": {
            "total": len(items),
            "pending": pending_count,
            "underReview": under_review_count,
            "actionRequired": action_required_count,
            "resolved": resolved_count,
            "closed": closed_count,
            "unresolved": unresolved_count,
        },
    }


@app.patch("/api/v1/follow-ups/{request_id}")
def update_follow_up(
    request_id: str,
    payload: FollowUpUpdateRequest,
    officer_user: dict[str, Any] = Depends(auth.require_roles("officer", "admin")),
):
    existing = database.get_follow_up_request(request_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Follow-up request not found.")

    linked_incident = database.get_incident(existing["incidentId"])
    if not linked_incident:
        raise HTTPException(
            status_code=404,
            detail="Linked incident no longer exists.",
        )

    updated = database.update_follow_up_request(
        request_id=request_id,
        status=payload.status,
        officer_response=payload.officerResponse,
        officer_user_id=officer_user["id"],
    )
    return {"followUp": updated}
