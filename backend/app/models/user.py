from pydantic import BaseModel, Field, EmailStr
from typing import Optional
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    DEVELOPER = "developer"
    ADMIN = "admin"

class UserBase(BaseModel):
    email: EmailStr
    display_name: str
    photo_url: Optional[str] = None
    role: UserRole = UserRole.DEVELOPER
    organization: Optional[str] = None

class UserCreate(UserBase):
    uid: str

class User(UserBase):
    uid: str
    apigee_developer_id: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        from_attributes = True
