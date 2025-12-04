from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class ProductAccess(str, Enum):
    PUBLIC = "public"
    PRIVATE = "private"
    INTERNAL = "internal"

class ApiProductBase(BaseModel):
    name: str = Field(..., description="Internal Apigee Name")
    display_name: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    environments: List[str] = []
    access: ProductAccess = ProductAccess.PUBLIC
    proxies: List[str] = []
    attributes: Dict[str, str] = {}

class ApiProductCreate(ApiProductBase):
    pass

class ApiProduct(ApiProductBase):
    id: str = Field(..., alias="name") # Use name as ID
    last_synced_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        from_attributes = True
        populate_by_name = True
