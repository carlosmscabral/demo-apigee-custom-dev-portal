from fastapi import APIRouter, HTTPException
from typing import List
from app.db import get_db
from app.models.product import ApiProduct

router = APIRouter(
    prefix="/products",
    tags=["products"]
)

@router.get("", response_model=List[ApiProduct])
async def get_products():
    db = get_db()
    products_ref = db.collection("products")
    docs = products_ref.stream()
    
    products = []
    for doc in docs:
        products.append(ApiProduct(**doc.to_dict()))
    
    return products
