from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="BRB Developer Portal API",
    description="Backend-for-Frontend (BFF) for BRB Developer Portal",
    version="0.1.0",
)

from app.config import get_settings

settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.routers import products

app.include_router(products.router)

@app.get("/")
async def root():
    return {"message": "Welcome to BRB Developer Portal API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}
