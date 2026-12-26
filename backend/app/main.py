from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]

load_dotenv(
    BASE_DIR / ".env",
    override=True
)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.database import Base, engine

# Import models before creating database tables
from backend.app.models.user import User
from backend.app.models.order import Order
from backend.app.models.payment import Payment
from backend.app.models.cart import CartItem

# Import API routers
from backend.app.routers.auth import router as auth_router
from backend.app.routers.dishes import router as dishes_router
from backend.app.routers.cart import router as cart_router
from backend.app.routers.orders import router as orders_router
from backend.app.routers.restaurants import router as restaurants_router
from backend.app.routers.recommendations import router as recommendations_router
from backend.app.routers.chat import router as chat_router
from backend.app.routers.payments import router as payments_router


# Initialize FastAPI
app = FastAPI(
    title="Twiggy Commerce API",
    description="AI-powered food ordering platform",
    version="1.0.0"
)


# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create database tables
Base.metadata.create_all(bind=engine)


# Register API routers
app.include_router(auth_router)
app.include_router(dishes_router)
app.include_router(cart_router)
app.include_router(orders_router)
app.include_router(restaurants_router)
app.include_router(recommendations_router)
app.include_router(chat_router)
app.include_router(payments_router)


# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to Twiggy Commerce API",
        "status": "running"
    }


# Health check endpoint
@app.get("/health")
def health():
    return {
        "status": "healthy"
    }
