from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import httpx
import base64
import json
import re

from middleware.auth_middleware import get_current_user
from database import get_db
from config import settings

router = APIRouter()

GROQ_VISION_URL = "https://api.groq.com/openai/v1/chat/completions"
VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"

ANALYSIS_PROMPT = """You are an expert electrical engineer analyzing a circuit schematic.
Analyze this circuit image carefully and return ONLY a JSON object:

{
  "circuit_type": "Type of circuit",
  "complexity": "beginner|intermediate|advanced",
  "overview": "2-3 sentence summary of what this circuit does",
  "components_identified": [
    {
      "component": "Component name",
      "value": "Value if visible or null",
      "quantity": 1,
      "purpose": "What it does"
    }
  ],
  "potential_issues": [
    {
      "severity": "critical|warning|info",
      "issue": "Issue title",
      "description": "Detailed explanation",
      "fix": "Specific fix"
    }
  ],
  "improvements": [
    {
      "title": "Improvement title",
      "description": "What to improve and why",
      "impact": "high|medium|low"
    }
  ],
  "safety_concerns": ["safety issue as string"],
  "design_score": {
    "score": 7,
    "out_of": 10,
    "reasoning": "Why this score"
  },
  "student_tips": ["tip for EE students"],
  "estimated_cost_inr": "Rough cost in INR"
}"""


async def call_groq_vision(image_bytes: bytes, mime_type: str) -> dict:
    image_b64 = base64.b64encode(image_bytes).decode("utf-8")
    data_url = f"data:{mime_type};base64,{image_b64}"

    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    payload = {
        "model": VISION_MODEL,
        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {"url": data_url}
                    },
                    {
                        "type": "text",
                        "text": ANALYSIS_PROMPT
                    }
                ]
            }
        ],
        "temperature": 0.2,
        "max_tokens": 2048,
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(GROQ_VISION_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()

    content = data["choices"][0]["message"]["content"]
    clean = re.sub(r"```json|```", "", content).strip()
    return json.loads(clean)


@router.post("/schematic")
async def analyze_schematic(
    file: UploadFile = File(...),
    notes: Optional[str] = Form(None),
    current_user=Depends(get_current_user),
):
    allowed_types = {
        "image/jpeg": "image/jpeg",
        "image/jpg": "image/jpeg",
        "image/png": "image/png",
        "image/webp": "image/webp",
    }

    content_type = file.content_type.lower()
    if content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG, WebP supported. PDF not supported with this backend."
        )

    file_bytes = await file.read()

    if len(file_bytes) > 4 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 4MB for vision model.")

    mime_type = allowed_types[content_type]

    try:
        result = await call_groq_vision(file_bytes, mime_type)
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=502, detail=f"JSON parse error: {str(e)}")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=502, detail=f"Vision API error: {e.response.text[:300]}")
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Analysis failed: {str(e)}")

    if notes:
        result["user_notes"] = notes

    db = get_db()
    await db.sessions.insert_one({
        "user_id": current_user["user_id"],
        "circuit_description": f"Schematic: {file.filename}",
        "result": result,
        "module": "analyzer",
        "filename": file.filename,
        "created_at": datetime.utcnow(),
    })

    return {"filename": file.filename, "analysis": result}