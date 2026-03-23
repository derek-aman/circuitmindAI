from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import matplotlib
matplotlib.use('Agg')
import schemdraw
import schemdraw.elements as elm
import numpy as np
import json, re

from services.groq_service import call_groq
from middleware.auth_middleware import get_current_user
from database import get_db

router = APIRouter()

# ── Prompt → structured circuit JSON ──────────────────────────────────────────
CIRCUIT_PARSE_PROMPT = """You are a circuit design AI. Given a circuit description, return ONLY a JSON object.

{
  "title": "Circuit name",
  "description": "What this circuit does in 1-2 sentences",
  "components": [
    {
      "id": "R1",
      "type": "resistor",
      "value": "10kΩ",
      "label": "R1",
      "note": "Pull-up resistor"
    }
  ],
  "connections": "Plain English description of how components connect",
  "spice_netlist": "Complete LTspice-compatible netlist as a single string with \\n for newlines",
  "simulation_type": "transient|ac|dc",
  "simulation_params": {
    "type": "transient",
    "stop_time": "10ms",
    "step": "0.01ms"
  },
  "theory": "2-3 sentences explaining how this circuit works — good for students"
}

Component types allowed: resistor, capacitor, inductor, voltage_source, current_source, diode, transistor_npn, transistor_pnp, mosfet_n, mosfet_p, op_amp, ground, wire, led, zener, switch, transformer, ic_555

Rules:
- Every circuit must have at least one ground
- spice_netlist must be complete and correct for LTspice
- Keep components list to 3-8 components for clarity
- For simulation_type: use 'transient' for time-domain, 'ac' for frequency response, 'dc' for DC sweep"""


# ── Python simulation (no NgSpice needed) ─────────────────────────────────────
def simulate_rc_lowpass(R, C, f_start=1, f_stop=100000, points=200):
    """AC frequency response for RC low-pass filter"""
    freqs = np.logspace(np.log10(f_start), np.log10(f_stop), points)
    omega = 2 * np.pi * freqs
    H = 1 / np.sqrt(1 + (omega * R * C) ** 2)
    H_db = 20 * np.log10(H)
    f_c = 1 / (2 * np.pi * R * C)
    return {
        "type": "ac",
        "x_label": "Frequency (Hz)",
        "y_label": "Magnitude (dB)",
        "x": freqs.tolist(),
        "y": H_db.tolist(),
        "annotations": [{"x": f_c, "y": -3, "text": f"fc = {f_c:.1f} Hz"}],
        "x_log": True
    }

def simulate_rc_charging(R, C, V=5, points=300):
    """Transient charging curve for RC circuit"""
    tau = R * C
    t = np.linspace(0, 5 * tau, points)
    v = V * (1 - np.exp(-t / tau))
    return {
        "type": "transient",
        "x_label": "Time (s)",
        "y_label": "Voltage (V)",
        "x": t.tolist(),
        "y": v.tolist(),
        "annotations": [
            {"x": tau, "y": V * 0.632, "text": f"τ = {tau*1000:.2f}ms\n63.2% = {V*0.632:.2f}V"}
        ],
        "x_log": False
    }

def simulate_555_astable(R1, R2, C):
    """555 timer astable waveform"""
    t_high = 0.693 * (R1 + R2) * C
    t_low = 0.693 * R2 * C
    period = t_high + t_low
    freq = 1 / period
    duty = (t_high / period) * 100

    t = np.linspace(0, 5 * period, 1000)
    v = np.zeros_like(t)
    for i, ti in enumerate(t):
        phase = ti % period
        v[i] = 3.3 if phase < t_high else 0

    return {
        "type": "transient",
        "x_label": "Time (ms)",
        "y_label": "Voltage (V)",
        "x": (t * 1000).tolist(),
        "y": v.tolist(),
        "annotations": [
            {"x": t_high * 500, "y": 3.5, "text": f"f = {freq:.1f} Hz\nDuty = {duty:.1f}%"}
        ],
        "x_log": False
    }

def simulate_voltage_divider(R1, R2, Vin=5, points=50):
    """DC sweep for voltage divider"""
    voltages = np.linspace(0, Vin, points)
    vout = voltages * R2 / (R1 + R2)
    return {
        "type": "dc",
        "x_label": "Vin (V)",
        "y_label": "Vout (V)",
        "x": voltages.tolist(),
        "y": vout.tolist(),
        "annotations": [
            {"x": Vin/2, "y": Vin * R2/(R1+R2)/2,
             "text": f"Vout = {Vin * R2/(R1+R2):.2f}V @ Vin={Vin}V"}
        ],
        "x_log": False
    }

def run_simulation(components: list, sim_type: str, title: str) -> dict:
    """Pick the right simulation based on circuit type"""
    title_lower = title.lower()

    # Extract component values
    resistors = [c for c in components if c["type"] == "resistor"]
    capacitors = [c for c in components if c["type"] == "capacitor"]

    def parse_val(v: str) -> float:
        v = v.upper().replace("Ω","").replace("OHM","").strip()
        multipliers = {"K": 1e3, "M": 1e6, "U": 1e-6, "N": 1e-9, "P": 1e-12, "F": 1e-15}
        for suffix, mult in multipliers.items():
            if v.endswith(suffix):
                return float(v[:-1]) * mult
        return float(re.sub(r'[^\d.]', '', v) or 1)

    R = parse_val(resistors[0]["value"]) if resistors else 10000
    C = parse_val(capacitors[0]["value"]) if capacitors else 1e-6
    R2 = parse_val(resistors[1]["value"]) if len(resistors) > 1 else R

    if "555" in title_lower or "astable" in title_lower or "oscillat" in title_lower:
        return simulate_555_astable(R, R2, C)
    elif "low pass" in title_lower or "filter" in title_lower or sim_type == "ac":
        return simulate_rc_lowpass(R, C)
    elif "divider" in title_lower:
        return simulate_voltage_divider(R, R2)
    else:
        return simulate_rc_charging(R, C)


# ── schemdraw: generate SVG from components list ──────────────────────────────
def generate_svg(components: list, title: str) -> str:
    try:
        with schemdraw.Drawing(show=False) as d:
            d.config(fontsize=11, inches_per_unit=0.5)

            has_source = any(c["type"] in ("voltage_source", "current_source") for c in components)

            # Left side — voltage source going up
            if has_source:
                for c in components:
                    if c["type"] == "voltage_source":
                        d.add(elm.SourceV().up().label(f'{c["label"]}\n{c["value"]}', loc="left"))
                        break
            else:
                d.add(elm.SourceV().up().label("Vin\n5V", loc="left"))

            # Top wire right
            d.add(elm.Line().right())

            # Series components
            series_types = ["resistor", "inductor", "led", "diode", "zener", "switch"]
            series = [c for c in components if c["type"] in series_types]
            for c in series:
                lbl = f'{c["label"]}\n{c["value"]}'
                if c["type"] == "resistor":
                    d.add(elm.Resistor().right().label(lbl))
                elif c["type"] == "inductor":
                    d.add(elm.Inductor2().right().label(lbl))
                elif c["type"] in ("diode", "led"):
                    d.add(elm.Diode().right().label(lbl))
                elif c["type"] == "zener":
                    d.add(elm.Zener().right().label(lbl))
                elif c["type"] == "switch":
                    d.add(elm.Switch().right().label(lbl))

            # Shunt capacitors going down
            shunts = [c for c in components if c["type"] == "capacitor"]
            if shunts:
                d.add(elm.Dot())
                for c in shunts:
                    d.add(elm.Capacitor().down().label(f'{c["label"]}\n{c["value"]}', loc="right"))

            # Bottom wire back left + ground
            d.add(elm.Line().left())
            d.add(elm.Ground())

        svg_bytes = d.get_imagedata('svg')
        svg_str = svg_bytes.decode('utf-8')
        svg_str = svg_str.replace('<svg ', '<svg style="width:100%;height:auto;display:block;" ', 1)
        return svg_str

    except Exception as e:
        return f'''<svg xmlns="http://www.w3.org/2000/svg" width="500" height="120">
  <rect width="500" height="120" fill="#f5f5f5" rx="8"/>
  <text x="250" y="65" text-anchor="middle" fill="#666" font-size="13" font-family="monospace">
    SVG error: {str(e)[:80]}
  </text>
</svg>'''


# ── Main endpoint ──────────────────────────────────────────────────────────────
class BuildRequest(BaseModel):
    prompt: str
    simulation: Optional[bool] = True

# @router.post("/build")
# async def build_circuit(
#     body: BuildRequest,
#     current_user=Depends(get_current_user),
# ):
#     if len(body.prompt.strip()) < 10:
#         raise HTTPException(status_code=400, detail="Prompt too short")

#     # Step 1: LLM → structured circuit JSON
#     try:
#         circuit = await call_groq(CIRCUIT_PARSE_PROMPT, body.prompt)
#     except Exception as e:
#         raise HTTPException(status_code=502, detail=f"LLM error: {str(e)}")

#     # Step 2: Generate SVG diagram
#     svg = generate_svg(
#         circuit.get("components", []),
#         circuit.get("title", "")
#     )

#     # Step 3: Run simulation
#     sim_data = None
#     if body.simulation:
#         try:
#             sim_data = run_simulation(
#                 circuit.get("components", []),
#                 circuit.get("simulation_type", "transient"),
#                 circuit.get("title", "")
#             )
#         except Exception:
#             sim_data = None

#     # Step 4: Save session
#     db = get_db()
#     await db.sessions.insert_one({
#         "user_id": current_user["user_id"],
#         "circuit_description": body.prompt,
#         "result": circuit,
#         "module": "builder",
#         "created_at": datetime.utcnow(),
#     })

#     return {
#         "circuit": circuit,
#         "svg": svg,
#         "simulation": sim_data,
#     }


@router.post("/build")
async def build_circuit(
    body: BuildRequest,
    current_user=Depends(get_current_user),
):
    if len(body.prompt.strip()) < 10:
        raise HTTPException(status_code=400, detail="Prompt too short")

    # Step 1: LLM → structured circuit JSON
    try:
        circuit = await call_groq(CIRCUIT_PARSE_PROMPT, body.prompt)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"LLM error: {str(e)}")

    # Step 2: Generate SVG diagram
    try:
        svg = generate_svg(circuit.get("components", []), circuit.get("title", ""))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"SVG error: {str(e)}")

    # Step 3: Run simulation
    sim_data = None
    if body.simulation:
        try:
            sim_data = run_simulation(
                circuit.get("components", []),
                circuit.get("simulation_type", "transient"),
                circuit.get("title", "")
            )
        except Exception as e:
            sim_data = None

    # Step 4: Save session
    try:
        db = get_db()
        await db.sessions.insert_one({
            "user_id": current_user["user_id"],
            "circuit_description": body.prompt,
            "result": circuit,
            "module": "builder",
            "created_at": datetime.utcnow(),
        })
    except Exception:
        pass

    return {
        "circuit": circuit,
        "svg": svg,
        "simulation": sim_data,
    }


@router.post("/test")
async def test_builder(current_user=Depends(get_current_user)):
    """Quick test to isolate which step fails"""
    results = {}

    # Test 1: Groq
    try:
        circuit = await call_groq(CIRCUIT_PARSE_PROMPT, "Simple RC circuit R=10k C=100nF")
        results["groq"] = "OK"
        results["circuit_keys"] = list(circuit.keys())
    except Exception as e:
        results["groq"] = f"FAILED: {str(e)}"
        return results

    # Test 2: SVG
    try:
        svg = generate_svg(circuit.get("components", []), circuit.get("title", ""))
        results["svg"] = f"OK - {len(svg)} chars"
    except Exception as e:
        results["svg"] = f"FAILED: {str(e)}"

    # Test 3: Simulation
    try:
        sim = run_simulation(circuit.get("components", []), "transient", circuit.get("title", ""))
        results["simulation"] = "OK"
    except Exception as e:
        results["simulation"] = f"FAILED: {str(e)}"

    return results
