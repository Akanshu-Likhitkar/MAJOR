from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path

from backend.routes import router
from backend.auth import router as auth_router
from backend.resume import router as resume_router

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

print("Frontend directory:", FRONTEND_DIR)
print("CSS exists:", (FRONTEND_DIR / "style.css").is_file())
print("JS exists:", (FRONTEND_DIR / "app.js").is_file())

app = FastAPI(title="TalentMind V4")

app.include_router(auth_router)
app.include_router(router)
app.include_router(resume_router)

@app.get("/")
def home():
    return FileResponse(FRONTEND_DIR / "index.html")

@app.get("/api/health")
def health():
    return {"status": "running"}

@app.get("/style.css")
def stylesheet():
    return FileResponse(
        FRONTEND_DIR / "style.css",
        media_type="text/css"
    )

@app.get("/app.js")
def javascript():
    return FileResponse(
        FRONTEND_DIR / "app.js",
        media_type="application/javascript"
    )

app.mount(
    "/static",
    StaticFiles(directory=str(FRONTEND_DIR)),
    name="static"
)