from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime

class DebugSession(BaseModel):
    user_id: str
    circuit_description: str
    result: dict
    module: str  # "debugger" | "components" | "spice"
    created_at: datetime = None

class SessionOut(BaseModel):
    id: str
    circuit_description: str
    result: dict
    module: str
    created_at: datetime
