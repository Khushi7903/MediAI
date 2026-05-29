from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.core.database import engine, Base
from app.api.routes import auth, users, articles, ai, appointments, contact
from app.api.routes import prescriptions, availability
from app.api.routes import reviews, health_metrics, chat

# Import models so SQLAlchemy can register them before create_all
from app.models import User, Article, Appointment  # noqa: F401
from app.models.prescription import Prescription  # noqa: F401
from app.models.availability import DoctorAvailability  # noqa: F401
from app.models.review import Review  # noqa: F401
from app.models.health_metric import HealthMetric  # noqa: F401
from app.models.message import Message  # noqa: F401

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.VERSION,
    description="AI-Integrated Healthcare Portal REST API",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://localhost:5173",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(articles.router, prefix="/api/articles", tags=["Articles"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI Assistant"])
app.include_router(appointments.router, prefix="/api/appointments", tags=["Appointments"])
app.include_router(prescriptions.router, prefix="/api/prescriptions", tags=["Prescriptions"])
app.include_router(availability.router, prefix="/api/availability", tags=["Availability"])
app.include_router(reviews.router, prefix="/api/reviews", tags=["Reviews"])
app.include_router(health_metrics.router, prefix="/api/health-metrics", tags=["Health Metrics"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat"])
app.include_router(contact.router, prefix="/api", tags=["Contact"])


@app.get("/")
async def root():
    return {"message": settings.APP_NAME, "version": settings.VERSION, "status": "running"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
