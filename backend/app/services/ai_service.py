from typing import List, Dict, Any, Optional
import asyncio
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

# ─── Re-export the LangChain / LangGraph implementations ─────────────────────
# These are the authoritative implementations now.
# ai_service.py is kept as a thin compatibility shim.

from app.services.langchain_service import chat_with_health_assistant  # noqa: F401
from app.services.langgraph_service import analyze_symptoms_with_langgraph  # noqa: F401


# ─── health_tips helper (still used by the /health-tips route) ───────────────
# Chat and symptom analysis are now fully handled by the imported functions above.
