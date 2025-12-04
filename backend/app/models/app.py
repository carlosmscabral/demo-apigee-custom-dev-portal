from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class AppStatus(str, Enum):
    DRAFT = "draft"
    PENDING_APPROVAL = "pending_approval"
    ACTIVE = "active"
    REVOKED = "revoked"

class AppCredential(BaseModel):
    consumer_key: str
    consumer_secret: Optional[str] = None # Often hidden
    issued_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None

class AppBase(BaseModel):
    name: str
    display_name: str
    description: Optional[str] = None
    api_products: List[str] = []
    callback_urls: List[str] = []

class AppCreate(AppBase):
    pass

class App(AppBase):
    id: str
    owner_id: str
    apigee_app_id: Optional[str] = None
    status: AppStatus = AppStatus.DRAFT
    credentials: Optional[AppCredential] = None
    mtls_info: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        from_attributes = True
