from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from services.groq_service import call_groq
from middleware.auth_middleware import get_current_user
from database import get_db

router = APIRouter()

SYSTEM_PROMPT = """You are CircuitMind AI's SPICE netlist generator.
Generate simulation-ready SPICE netlists for LTspice/NgSpice.
Return ONLY a JSON object:
{
  "title": "Circuit name",
  "simulator": "LTspice",
  "netlist": "Complete SPICE netlist as a string with \\n for newlines",
  "components_used": [
    {"ref": "R1", "value": "10k", "description": "Pull-up resistor"}
  ],
  "simulation_commands": [
    ".tran 1ms 100ms",
    ".probe V(out)"
  ],
  "notes": [
    "Important note about the simulation"
  ],
  "how_to_run": "Step by step: how to run this in LTspice"
}
Rules:
- netlist must be complete and syntactically correct for LTspice
- Include .model statements if needed
- Add comments in netlist with semicolons
- simulation_commands: 2-4 relevant commands
- notes: 1-3 important simulation tips"""

class SpiceRequest(BaseModel):
    circuit_description: str
    simulator: Optional[str] = "LTspice"
    include_analysis: Optional[str] = "transient"

@router.post("/generate")
async def generate_spice(
    body: SpiceRequest,
    current_user=Depends(get_current_user),
):
    user_message = f"""Circuit: {body.circuit_description}
Target simulator: {body.simulator}
Analysis type: {body.include_analysis}"""

    try:
        result = await call_groq(SYSTEM_PROMPT, user_message)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"LLM error: {str(e)}")

    db = get_db()
    await db.sessions.insert_one({
        "user_id": current_user["user_id"],
        "circuit_description": body.circuit_description,
        "result": result,
        "module": "spice",
        "created_at": datetime.utcnow(),
    })

    return result

@router.get("/history")
async def get_spice_history(current_user=Depends(get_current_user)):
    db = get_db()
    cursor = db.sessions.find(
        {"user_id": current_user["user_id"], "module": "spice"},
        sort=[("created_at", -1)],
        limit=20,
    )
    sessions = []
    async for s in cursor:
        sessions.append({
            "id": str(s["_id"]),
            "circuit_description": s["circuit_description"][:100],
            "title": s["result"].get("title", ""),
            "created_at": s["created_at"],
        })
    return sessions
