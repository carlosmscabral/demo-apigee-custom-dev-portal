import os
import sys
from datetime import datetime

# Add backend to path to import app modules
sys.path.append(os.path.join(os.path.dirname(__file__), '../backend'))

from google.cloud import firestore
from app.models.product import ApiProduct, ProductAccess

# Configuration (Quick & Dirty for seeding)
PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT", "cabral-bank-dev")
db = firestore.Client(project=PROJECT_ID)

def seed_products():
    print(f"🌱 Seeding API Products into project: {PROJECT_ID}...")
    
    products = [
        ApiProduct(
            name="payments-api",
            display_name="Payments API",
            description="Process global payments, transfers, and real-time settlements.",
            icon_url="https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/payments/default/48px.svg",
            access=ProductAccess.PUBLIC,
            environments=["prod", "test"],
            proxies=["payments-v1"]
        ),
        ApiProduct(
            name="accounts-api",
            display_name="Accounts API",
            description="Manage customer accounts, balances, and transaction history.",
            icon_url="https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/account_balance/default/48px.svg",
            access=ProductAccess.PUBLIC,
            environments=["prod", "test"],
            proxies=["accounts-v1"]
        ),
        ApiProduct(
            name="investments-api",
            display_name="Investments API",
            description="Access investment portfolios, market data, and trading capabilities.",
            icon_url="https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/trending_up/default/48px.svg",
            access=ProductAccess.PRIVATE,
            environments=["prod"],
            proxies=["investments-v1"]
        )
    ]

    batch = db.batch()
    for p in products:
        doc_ref = db.collection("products").document(p.id)
        batch.set(doc_ref, p.model_dump())
    
    batch.commit()
    print(f"✅ Seeded {len(products)} products.")

if __name__ == "__main__":
    seed_products()
