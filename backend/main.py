import os
from io import BytesIO
from pathlib import Path
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import errors, types
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field

# Load environment variables securely from backend/.env
env_path = Path(__file__).resolve().parent / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()

app = FastAPI(
    title="EcoLink AI API",
    description="Backend API for waste reporting and AI-assisted waste analysis",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_FILE_SIZE = 8 * 1024 * 1024  # 8 MB
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}

WasteCategory = Literal[
    "plastic",
    "paper",
    "glass",
    "metal",
    "organic",
    "electronic",
    "textile",
    "hazardous",
    "mixed",
    "unknown",
]


class WasteAnalysisResult(BaseModel):
    category: WasteCategory = Field(
        description="Waste category: plastic, paper, glass, metal, organic, electronic, textile, hazardous, mixed, or unknown."
    )
    item: str = Field(
        description="Specific waste item identified (e.g., 'plastic water bottle', 'aluminum soda can', 'cardboard box')."
    )
    is_recyclable: bool = Field(
        description="Whether the item is recyclable."
    )
    is_compostable: bool = Field(
        description="Whether the item is compostable."
    )
    requires_special_disposal: bool = Field(
        description="Whether the item requires special disposal (e.g. hazardous facility, e-waste drop-off)."
    )
    suggested_disposal_method: str = Field(
        description="Suggested, actionable disposal method for the user."
    )
    confidence: float = Field(
        ge=0.0,
        le=1.0,
        description="Confidence level between 0.0 and 1.0."
    )


CLASSIFICATION_PROMPT = (
    "You are an expert waste classification and recycling AI for the EcoLink platform.\n"
    "Analyze the uploaded image and identify:\n"
    "1. Waste category: one of plastic, paper, glass, metal, organic, electronic, textile, hazardous, mixed, or unknown.\n"
    "2. Specific waste item name.\n"
    "3. Whether it is recyclable (is_recyclable).\n"
    "4. Whether it is compostable (is_compostable).\n"
    "5. Whether it requires special disposal (requires_special_disposal).\n"
    "6. Suggested disposal method (clear, practical steps).\n"
    "7. Confidence level (float from 0.0 to 1.0).\n\n"
    "If the image does not show any waste or is blank, blurry, or unrelated to waste, set category to 'unknown', "
    "item to 'unknown', and suggest uploading a clearer photo of the waste item."
)


def get_gemini_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API is not configured on the server. Please set GEMINI_API_KEY in backend/.env.",
        )
    return genai.Client(api_key=api_key)


@app.get("/")
def home():
    return {
        "message": "Welcome to EcoLink AI API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "EcoLink AI Backend",
    }


@app.post("/api/v1/analyze-waste")
async def analyze_waste(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPEG, PNG, or WebP image.",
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
            detail="The uploaded image is empty.",
        )

    try:
        image = Image.open(BytesIO(contents))
        image.verify()
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image.",
        )

    # Initialize Gemini client
    client = get_gemini_client()
    model_name = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
    image_part = types.Part.from_bytes(data=contents, mime_type=file.content_type)

    try:
        response = await client.aio.models.generate_content(
            model=model_name,
            contents=[image_part, CLASSIFICATION_PROMPT],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=WasteAnalysisResult,
                temperature=0.1,
            ),
        )
    except errors.APIError as exc:
        status_code = getattr(exc, "code", None)
        if status_code == 429:
            raise HTTPException(
                status_code=429,
                detail="Gemini API rate limit exceeded. Please wait a moment and try again.",
            )
        elif status_code in {401, 403}:
            raise HTTPException(
                status_code=502,
                detail="Gemini API authentication failed. Please verify your GEMINI_API_KEY in backend/.env.",
            )
        else:
            raise HTTPException(
                status_code=502,
                detail="Failed to communicate with Gemini AI service.",
            )
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while analyzing the waste image.",
        )

    analysis: WasteAnalysisResult | None = None
    if response.parsed and isinstance(response.parsed, WasteAnalysisResult):
        analysis = response.parsed
    elif response.text:
        try:
            analysis = WasteAnalysisResult.model_validate_json(response.text)
        except Exception:
            pass

    if analysis is None:
        raise HTTPException(
            status_code=502,
            detail="Gemini AI returned an unparseable response format.",
        )

    analysis_data = analysis.model_dump()

    return {
        "status": "success",
        "filename": file.filename,
        "message": f"Identified as {analysis.item} ({analysis.category}). {analysis.suggested_disposal_method}",
        "category": analysis.category,
        "item": analysis.item,
        "is_recyclable": analysis.is_recyclable,
        "is_compostable": analysis.is_compostable,
        "requires_special_disposal": analysis.requires_special_disposal,
        "suggested_disposal_method": analysis.suggested_disposal_method,
        "confidence": analysis.confidence,
        "analysis": analysis_data,
    }