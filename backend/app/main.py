from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import admin, generate, templates

app = FastAPI(title="Project Generator API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router,     prefix="/api/admin",  tags=["admin"])
app.include_router(templates.router, prefix="/api",        tags=["templates"])
app.include_router(generate.router,  prefix="/api",        tags=["generate"])


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok", "version": "1.0.0"}
