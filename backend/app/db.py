from google.cloud import firestore
from app.config import get_settings

settings = get_settings()

# Initialize Firestore Client
# In Cloud Run, this uses the default service account.
# Locally, it uses GOOGLE_APPLICATION_CREDENTIALS or gcloud default auth.
db = firestore.Client(project=settings.GOOGLE_CLOUD_PROJECT, database=settings.FIRESTORE_DATABASE)

def get_db():
    return db
