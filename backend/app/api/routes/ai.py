from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.api.deps import get_current_user
from app.models.user import User
from app.services.langchain_service import chat_with_health_assistant
from app.services.langgraph_service import analyze_symptoms_with_langgraph

router = APIRouter()


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = []


class ChatResponse(BaseModel):
    response: str


class SymptomRequest(BaseModel):
    symptoms: List[str]


@router.post("/chat", response_model=ChatResponse)
async def ai_chat(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    history = [msg.model_dump() for msg in payload.history]
    response = await chat_with_health_assistant(payload.message, history)
    return ChatResponse(response=response)


@router.post("/symptoms")
async def symptom_checker(
    payload: SymptomRequest,
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    if not payload.symptoms:
        return {"error": "Please provide at least one symptom"}
    result = await analyze_symptoms_with_langgraph(payload.symptoms)
    return result


@router.get("/health-tips")
async def health_tips():
    tips = [
        {"tip": "Drink at least 8 glasses of water daily to stay hydrated.", "category": "Hydration"},
        {"tip": "Aim for 7-9 hours of quality sleep each night.", "category": "Sleep"},
        {"tip": "Exercise for at least 30 minutes, 5 days a week.", "category": "Exercise"},
        {"tip": "Eat a balanced diet with plenty of fruits and vegetables.", "category": "Nutrition"},
        {"tip": "Practice mindfulness or meditation to reduce stress.", "category": "Mental Health"},
        {"tip": "Schedule regular health check-ups and screenings.", "category": "Preventive Care"},
        {"tip": "Wash hands frequently to prevent infections.", "category": "Hygiene"},
        {"tip": "Limit processed foods, sugar, and saturated fats.", "category": "Nutrition"},
        {"tip": "Stay socially connected for better mental wellbeing.", "category": "Mental Health"},
        {"tip": "Avoid smoking and limit alcohol consumption.", "category": "Lifestyle"},
    ]
    return {"tips": tips}


@router.get("/graph-info")
async def graph_info():
    """Returns metadata about the LangGraph symptom analysis pipeline."""
    return {
        "framework": "LangGraph + LangChain",
        "llm": "Google Gemini (via langchain-google-genai)",
        "nodes": [
            {
                "id": "assess",
                "name": "Assess Severity",
                "description": "Classifies symptom urgency: mild / moderate / severe / emergency",
            },
            {
                "id": "analyze",
                "name": "Analyze Conditions",
                "description": "Identifies possible medical conditions from symptom pattern",
            },
            {
                "id": "emergency",
                "name": "Emergency Response",
                "description": "Fast-path for life-threatening symptoms — immediate guidance",
            },
            {
                "id": "recommend",
                "name": "Generate Recommendations",
                "description": "Produces personalised, severity-appropriate action steps",
            },
        ],
        "edges": [
            {"from": "assess", "to": "emergency", "condition": "needs_emergency == true"},
            {"from": "assess", "to": "analyze", "condition": "needs_emergency == false"},
            {"from": "analyze", "to": "recommend"},
            {"from": "recommend", "to": "END"},
            {"from": "emergency", "to": "END"},
        ],
    }
