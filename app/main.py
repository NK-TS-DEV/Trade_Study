import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings

if sys.platform == "win32":
    try:
        import winloop

        winloop.install()
        print("use winloop")
    except ImportError:
        print("use standart asincio")
else:
    try:
        import uvloop

        uvloop.install()
        print("use uvloop")
    except ImportError:
        print("Use  common asyncio")

app = FastAPI(title="Trade&Study")


app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"message": "Welcome to Trade&Study API!", "docs": "/docs"}
