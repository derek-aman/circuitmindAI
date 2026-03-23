from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from services.groq_service import call_groq
from middleware.auth_middleware import get_current_user
from database import get_db

router = APIRouter()

SYSTEM_PROMPT = """You are CircuitMind AI, an expert electrical engineering circuit analyzer.
Analyze the circuit description and return ONLY a JSON object with this exact structure:
{
  "summary": "1-2 sentence overview of the circuit and the problem",
  "faults": [
    {
      "severity": "critical|warning|info",
      "title": "Short fault name (max 6 words)",
      "description": "What is wrong and why (1-2 sentences)",
      "fix": "Specific actionable fix with component values"
    }
  ],
  "spice_snippet": "5-10 line SPICE netlist snippet for the key issue",
  "verdict": "One sentence bottom line conclusion",
  "confidence": "high|medium|low"
}
Rules:
- faults array: 2-4 items only
- Be specific with component values (resistor values, voltages, etc.)
- SPICE must be syntactically correct
- confidence reflects how clear the problem description was"""

class DebugRequest(BaseModel):
    circuit_description: str

@router.post("/analyze")
async def analyze_circuit(
    body: DebugRequest,
    current_user=Depends(get_current_user),
):
    if len(body.circuit_description.strip()) < 20:
        raise HTTPException(status_code=400, detail="Description too short")

    try:
        result = await call_groq(SYSTEM_PROMPT, body.circuit_description)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"LLM error: {str(e)}")

    db = get_db()
    await db.sessions.insert_one({
        "user_id": current_user["user_id"],
        "circuit_description": body.circuit_description,
        "result": result,
        "module": "debugger",
        "created_at": datetime.utcnow(),
    })

    return result

@router.get("/history")
async def get_history(current_user=Depends(get_current_user)):
    db = get_db()
    cursor = db.sessions.find(
        {"user_id": current_user["user_id"], "module": "debugger"},
        sort=[("created_at", -1)],
        limit=20,
    )
    sessions = []
    async for s in cursor:
        sessions.append({
            "id": str(s["_id"]),
            "circuit_description": s["circuit_description"][:100],
            "verdict": s["result"].get("verdict", ""),
            "created_at": s["created_at"],
        })
    return sessions
