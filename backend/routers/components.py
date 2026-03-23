from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from services.groq_service import call_groq
from middleware.auth_middleware import get_current_user
from database import get_db

router = APIRouter()

SYSTEM_PROMPT = """You are CircuitMind AI's component selection engine.
Given the component requirements, return ONLY a JSON object:
{
  "query_summary": "What the user needs in one sentence",
  "recommendations": [
    {
      "rank": 1,
      "part_number": "e.g. IRF540N",
      "manufacturer": "e.g. Infineon",
      "description": "What this component is",
      "key_specs": {
        "spec1_name": "spec1_value",
        "spec2_name": "spec2_value"
      },
      "why_recommended": "Why this fits the requirements",
      "tradeoffs": "What you give up with this choice",
      "approx_price_inr": "e.g. ₹45-80",
      "buy_link_query": "exact search term for Digi-Key/Mouser"
    }
  ],
  "selection_tip": "1-2 sentence expert tip for this component category",
  "alternative_topology": "Optional: suggest a different approach if applicable"
}
Rules:
- Give exactly 3 recommendations ranked best to worst fit
- key_specs: 3-5 most important specs for this component type
- Be specific with real part numbers that actually exist
- approx_price_inr: rough Indian market price"""

class ComponentRequest(BaseModel):
    component_type: str
    requirements: str
    application: Optional[str] = ""

@router.post("/search")
async def search_components(
    body: ComponentRequest,
    current_user=Depends(get_current_user),
):
    user_message = f"""Component type: {body.component_type}
Requirements: {body.requirements}
Application: {body.application or 'Not specified'}"""

    try:
        result = await call_groq(SYSTEM_PROMPT, user_message)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"LLM error: {str(e)}")

    db = get_db()
    await db.sessions.insert_one({
        "user_id": current_user["user_id"],
        "circuit_description": body.requirements,
        "result": result,
        "module": "components",
        "created_at": datetime.utcnow(),
    })

    return result
