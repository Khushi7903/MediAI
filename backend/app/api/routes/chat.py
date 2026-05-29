from typing import List
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query, status
from sqlalchemy.orm import Session
from app.core.database import get_db, SessionLocal
from app.core.security import decode_token
from app.api.deps import get_current_user
from app.models.user import User, UserRole
from app.models.appointment import Appointment, AppointmentStatus
from app.models.message import Message
from app.schemas.message import MessageResponse
from app.services.connection_manager import manager

router = APIRouter()


def _auth_ws(token: str, db: Session) -> User:
    """Authenticate a WebSocket connection via JWT query param."""
    payload = decode_token(token)
    if not payload:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    return db.query(User).filter(User.id == int(user_id), User.is_active == True).first()


def _can_access_chat(appointment: Appointment, user: User) -> bool:
    return appointment.patient_id == user.id or appointment.doctor_id == user.id


@router.get("/{appointment_id}/history", response_model=List[MessageResponse])
def get_chat_history(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    if not _can_access_chat(appt, current_user):
        raise HTTPException(status_code=403, detail="Not authorized")

    messages = db.query(Message).filter(
        Message.appointment_id == appointment_id
    ).order_by(Message.sent_at.asc()).all()

    # Mark unread messages as read
    for msg in messages:
        if not msg.is_read and msg.sender_id != current_user.id:
            msg.is_read = True
    db.commit()

    results = []
    for m in messages:
        item = MessageResponse.model_validate(m)
        if m.sender:
            item.sender_name = m.sender.full_name
            item.sender_role = m.sender.role.value
        results.append(item)
    return results


@router.websocket("/{appointment_id}/ws")
async def chat_websocket(
    appointment_id: int,
    websocket: WebSocket,
    token: str = Query(...),
):
    db: Session = SessionLocal()
    try:
        user = _auth_ws(token, db)
        if not user:
            await websocket.close(code=4001)
            return

        appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
        if not appt or not _can_access_chat(appt, user):
            await websocket.close(code=4003)
            return

        await manager.connect(appointment_id, websocket, user.id)

        # Send recent history on connect
        messages = db.query(Message).filter(
            Message.appointment_id == appointment_id
        ).order_by(Message.sent_at.asc()).limit(50).all()

        for m in messages:
            await websocket.send_json({
                "type": "history",
                "id": m.id,
                "sender_id": m.sender_id,
                "sender_name": m.sender.full_name if m.sender else "",
                "sender_role": m.sender.role.value if m.sender else "",
                "content": m.content,
                "sent_at": m.sent_at.isoformat(),
                "is_read": m.is_read,
            })

        try:
            while True:
                data = await websocket.receive_json()
                content = (data.get("content") or "").strip()
                if not content:
                    continue
                if len(content) > 2000:
                    await websocket.send_json({"type": "error", "detail": "Message too long"})
                    continue

                msg = Message(
                    appointment_id=appointment_id,
                    sender_id=user.id,
                    content=content,
                )
                db.add(msg)
                db.commit()
                db.refresh(msg)

                broadcast_payload = {
                    "type": "message",
                    "id": msg.id,
                    "sender_id": user.id,
                    "sender_name": user.full_name,
                    "sender_role": user.role.value,
                    "content": msg.content,
                    "sent_at": msg.sent_at.isoformat(),
                    "is_read": False,
                }
                await manager.send_to_all(appointment_id, broadcast_payload)

        except WebSocketDisconnect:
            manager.disconnect(appointment_id, websocket)
    finally:
        db.close()
