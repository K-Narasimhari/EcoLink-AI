from fastapi import FastAPI, UploadFile, File, HTTPException
from PIL import Image, UnidentifiedImageError
from io import BytesIO

app = FastAPI(
    title="EcoLink AI API",
    description="Backend API for waste reporting and AI-assisted waste analysis",
    version="1.0.0"
)

MAX_FILE_SIZE = 8 * 1024 * 1024  # 8 MB


@app.get("/")
def home():
    return {
        "message": "Welcome to EcoLink AI API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "EcoLink AI Backend"
    }


@app.post("/api/v1/analyze-waste")
async def analyze_waste(file: UploadFile = File(...)):
    if file.content_type not in {
        "image/jpeg",
        "image/png",
        "image/webp"
    }:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPEG, PNG, or WebP image."
        )

    contents = await file.read(MAX_FILE_SIZE + 1)

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Image must be 8 MB or smaller."
        )

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="The uploaded image is empty."
        )

    try:
        image = Image.open(BytesIO(contents))
        image.verify()
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid image."
        )

    return {
        "status": "image_received",
        "filename": file.filename,
        "message": "Image validated successfully. AI classification is not connected yet."
    }