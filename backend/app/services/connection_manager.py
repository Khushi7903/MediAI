from typing import Dict, List
from fastapi import WebSocket


class ConnectionManager:
    """Manages active WebSocket connections grouped by appointment_id."""

    def __init__(self):
        # appointment_id -> list of (websocket, user_id)
        self.active: Dict[int, List[tuple]] = {}

    async def connect(self, appointment_id: int, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if appointment_id not in self.active:
            self.active[appointment_id] = []
        self.active[appointment_id].append((websocket, user_id))

    def disconnect(self, appointment_id: int, websocket: WebSocket):
        if appointment_id in self.active:
            self.active[appointment_id] = [
                (ws, uid) for ws, uid in self.active[appointment_id] if ws != websocket
            ]
            if not self.active[appointment_id]:
                del self.active[appointment_id]

    async def broadcast(self, appointment_id: int, message: dict, exclude_ws: WebSocket = None):
        if appointment_id not in self.active:
            return
        dead = []
        for ws, uid in self.active[appointment_id]:
            if ws == exclude_ws:
                continue
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(appointment_id, ws)

    async def send_to_all(self, appointment_id: int, message: dict):
        """Send to every connection in the room (including sender)."""
        await self.broadcast(appointment_id, message, exclude_ws=None)


manager = ConnectionManager()
