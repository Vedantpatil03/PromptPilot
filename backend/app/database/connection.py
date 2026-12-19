
import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import PyMongoError

# Load environment variables
BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "promptpilot")

if not MONGODB_URI:
    raise ValueError("MONGODB_URI is missing in backend/.env")

# Create MongoDB client
client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=10000
)

# Select database
database = client[DATABASE_NAME]


def test_connection():
    """Check MongoDB Atlas connectivity."""
    try:
        client.admin.command("ping")
        print("MongoDB Atlas connected successfully!")
        print(f"Database selected: {DATABASE_NAME}")
        return True

    except PyMongoError as error:
        print("MongoDB connection failed!")
        print(f"Error: {error}")
        return False


def close_connection():
    """Close MongoDB client."""
    client.close()
