from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import List

class Settings(BaseSettings):
    # GCP
    GOOGLE_CLOUD_PROJECT: str = "cabral-bank-dev"
    GOOGLE_APPLICATION_CREDENTIALS: str | None = None
    
    # Firestore
    FIRESTORE_DATABASE: str = "(default)"
    
    # Apigee
    APIGEE_ORG: str = "cabral-bank-dev"
    APIGEE_ENV: str = "dev" # Updated to reflect BRB context
    
    # Integration
    PUB_SUB_TOPIC_APP_EVENTS: str = "portal-app-events"
    
    # Security
    SECRET_KEY: str = "dev-secret-key"
    ALLOWED_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:5174"]

    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()
