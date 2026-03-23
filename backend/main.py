from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, debugger, components, spice , builder, analyzer
from database import connect_db, disconnect_db

app = FastAPI(title="CircuitMind AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    await connect_db()

@app.on_event("shutdown")
async def shutdown():
    await disconnect_db()

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(debugger.router, prefix="/api/debug", tags=["Debugger"])
app.include_router(components.router, prefix="/api/components", tags=["Components"])
app.include_router(spice.router, prefix="/api/spice", tags=["SPICE"])
app.include_router(builder.router, prefix="/api/builder", tags=["Builder"])
app.include_router(analyzer.router, prefix="/api/analyze", tags=["Analyzer"])

@app.get("/")
def root():
    return {"status": "CircuitMind AI running"}
