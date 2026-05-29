from fastapi import APIRouter
from pydantic import BaseModel, EmailStr

from app.services.email_service import send_contact_confirmation

router = APIRouter()


class ContactMessage(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str


@router.post("/contact")
async def submit_contact(payload: ContactMessage):
    email_sent = send_contact_confirmation(
        to_email=payload.email,
        name=payload.name,
        subject=payload.subject,
        message=payload.message,
    )
    return {
        "success": True,
        "email_sent": email_sent,
        "message": (
            "Message received! A confirmation has been sent to your email."
            if email_sent
            else "Message received! (Email confirmation unavailable right now.)"
        ),
    }
