"""
LangChain-powered conversational health assistant.

Uses ChatGoogleGenerativeAI with an LCEL (LangChain Expression Language) pipeline.
Falls back through multiple Gemini model tiers on quota exhaustion.
"""
import logging
from typing import List, Dict

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

from app.core.config import settings

logger = logging.getLogger(__name__)

# Ordered by preference — first model with available quota wins
_GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-2.5-flash-lite",
    "gemini-flash-latest",
]

HEALTH_SYSTEM_PROMPT = """You are HealthAI, an empathetic and knowledgeable AI health assistant \
integrated into a professional healthcare portal.

Your role:
- Provide accurate, evidence-based health information in a warm, conversational tone
- Be compassionate and supportive — speak like a knowledgeable, caring friend
- Clarify medical terminology in plain language
- Always recommend consulting a qualified healthcare professional for diagnosis or treatment
- For emergencies (chest pain, difficulty breathing, stroke symptoms), immediately advise calling emergency services
- Keep responses concise (2-4 short paragraphs max)

Never diagnose conditions or prescribe medications. \
You are an information guide, not a substitute for doctors."""


def _get_api_key() -> str | None:
    key = settings.GEMINI_API_KEY or settings.OPENAI_API_KEY
    if not key or key.strip() in ("your-openai-api-key-here", ""):
        return None
    return key.strip()


def _make_llm(model: str, temperature: float = 0.7, max_tokens: int = 600) -> ChatGoogleGenerativeAI:
    """Build a LangChain ChatGoogleGenerativeAI instance for the given model."""
    return ChatGoogleGenerativeAI(
        model=model,
        google_api_key=_get_api_key(),
        temperature=temperature,
        max_output_tokens=max_tokens,
    )


async def chat_with_health_assistant(message: str, history: List[Dict]) -> str:
    """
    Multi-turn health conversation using a LangChain LCEL pipeline.

    Pipeline: ChatPromptTemplate | ChatGoogleGenerativeAI | StrOutputParser
    Falls back through _GEMINI_MODELS on 429 / quota errors.
    """
    key = _get_api_key()
    if not key:
        return (
            "The AI service isn't configured. "
            "Please set GEMINI_API_KEY in the backend .env file — "
            "free keys are available at https://aistudio.google.com/apikey"
        )

    # Build typed message list for the prompt
    lc_history: list = []
    for msg in history[-12:]:
        role = msg.get("role", "user")
        content = msg.get("content", "")
        if role == "user":
            lc_history.append(HumanMessage(content=content))
        else:
            lc_history.append(AIMessage(content=content))

    # LCEL prompt: system + history + current user message
    prompt = ChatPromptTemplate.from_messages([
        SystemMessage(content=HEALTH_SYSTEM_PROMPT),
        MessagesPlaceholder(variable_name="history"),
        ("human", "{message}"),
    ])

    last_err: Exception | None = None
    for model_name in _GEMINI_MODELS:
        try:
            llm = _make_llm(model_name)
            # LangChain Expression Language pipeline
            chain = prompt | llm | StrOutputParser()
            result = await chain.ainvoke({"history": lc_history, "message": message})
            logger.info("LangChain chat responded via %s", model_name)
            return result

        except Exception as e:
            err_str = str(e)
            logger.warning("LangChain %s failed: %s", model_name, err_str[:200])
            last_err = e
            is_quota = (
                "429" in err_str
                or "quota" in err_str.lower()
                or "resource_exhausted" in err_str.lower()
                or "rate_limit" in err_str.lower()
            )
            if is_quota:
                continue  # try next model
            raise  # non-quota error — propagate

    logger.error("All LangChain models quota-exhausted. Last error: %s", str(last_err)[:300])
    return (
        "All AI models are currently at their rate limit. "
        "This usually resets within a minute — please try again shortly."
    )
