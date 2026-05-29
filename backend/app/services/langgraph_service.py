"""
LangGraph-powered symptom analysis pipeline.

Graph topology:
  [assess_severity] ──► "emergency" ──► [emergency_response] ──► END
                    └──► "analyze"  ──► [analyze_conditions]
                                                │
                                    [generate_recommendations] ──► END

State flows through all nodes and accumulates the full analysis result.
"""
import json
import logging
from typing import TypedDict, List

from langgraph.graph import StateGraph, END
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
from langchain_core.output_parsers import StrOutputParser

from app.core.config import settings

logger = logging.getLogger(__name__)

_GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-2.5-flash-lite",
    "gemini-flash-latest",
]

# ─── Pipeline state ──────────────────────────────────────────────────────────

class SymptomState(TypedDict):
    symptoms: List[str]
    severity: str           # "mild" | "moderate" | "severe" | "emergency"
    needs_emergency: bool
    analysis: str
    possible_conditions: List[str]
    recommendations: str
    disclaimer: str


# ─── Shared LLM helper ───────────────────────────────────────────────────────

def _get_api_key() -> str | None:
    key = settings.GEMINI_API_KEY or settings.OPENAI_API_KEY
    if not key or key.strip() in ("your-openai-api-key-here", ""):
        return None
    return key.strip()


async def _llm_call(prompt: str, temperature: float = 0.2) -> str:
    """Call Gemini via LangChain with automatic model fallback."""
    key = _get_api_key()
    if not key:
        raise ValueError("No API key configured")

    last_err: Exception | None = None
    for model_name in _GEMINI_MODELS:
        try:
            llm = ChatGoogleGenerativeAI(
                model=model_name,
                google_api_key=key,
                temperature=temperature,
                max_output_tokens=512,
            )
            chain = llm | StrOutputParser()
            result = await chain.ainvoke([HumanMessage(content=prompt)])
            logger.debug("LangGraph node used model: %s", model_name)
            return result
        except Exception as e:
            err_str = str(e)
            last_err = e
            is_quota = (
                "429" in err_str
                or "quota" in err_str.lower()
                or "resource_exhausted" in err_str.lower()
            )
            if is_quota:
                logger.warning("LangGraph %s quota hit, trying next model", model_name)
                continue
            raise
    raise last_err  # type: ignore[misc]


def _strip_markdown_json(text: str) -> str:
    """Remove ```json ... ``` fencing if present."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.split("\n")
        # drop first line (``` or ```json) and last line (```)
        text = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
    return text.strip()


# ─── Node 1: Assess severity ─────────────────────────────────────────────────

async def assess_severity_node(state: SymptomState) -> SymptomState:
    """
    Classifies symptom urgency and checks for emergency flags.
    Updates: severity, needs_emergency
    """
    sym_text = ", ".join(state["symptoms"])
    prompt = f"""A patient reports these symptoms: {sym_text}

Classify the severity as exactly one of: mild, moderate, severe, emergency.

Severity definitions:
- emergency: chest pain, difficulty breathing, stroke signs (face drooping, arm weakness, speech difficulty), \
severe bleeding, loss of consciousness, signs of heart attack
- severe: high fever (>39°C/102°F), intense persistent pain, confusion, severe dehydration
- moderate: ongoing symptoms that limit daily activities, persistent for more than 2 days
- mild: minor discomfort, not significantly affecting daily life

Respond with ONLY valid JSON (no markdown, no extra text):
{{"severity": "mild|moderate|severe|emergency", "needs_emergency": true|false, "reasoning": "one sentence"}}"""

    try:
        raw = await _llm_call(prompt)
        data = json.loads(_strip_markdown_json(raw))
        return {
            **state,
            "severity": data.get("severity", "moderate"),
            "needs_emergency": bool(data.get("needs_emergency", False)),
        }
    except Exception as e:
        logger.warning("assess_severity_node error: %s", e)
        return {**state, "severity": "moderate", "needs_emergency": False}


# ─── Node 2a: Emergency fast-path ────────────────────────────────────────────

async def emergency_response_node(state: SymptomState) -> SymptomState:
    """
    Fast-path for emergency symptoms — no LLM call, immediate urgent response.
    Updates: analysis, possible_conditions, recommendations, disclaimer
    """
    sym_text = ", ".join(state["symptoms"])
    return {
        **state,
        "analysis": (
            f"⚠️ Your reported symptoms ({sym_text}) may indicate a medical emergency. "
            "These symptoms require immediate professional medical evaluation — do not wait."
        ),
        "possible_conditions": [
            "Acute cardiac event",
            "Respiratory emergency",
            "Neurological emergency (stroke / TIA)",
            "Severe systemic infection / sepsis",
            "Other life-threatening condition",
        ],
        "recommendations": (
            "1. CALL EMERGENCY SERVICES (112 / 911) IMMEDIATELY\n"
            "2. Do not attempt to drive — wait for emergency responders\n"
            "3. Stay calm; sit or lie down in a safe, comfortable position\n"
            "4. Loosen any tight clothing around your neck and chest\n"
            "5. Alert someone nearby of your condition and stay on the phone with emergency services"
        ),
        "disclaimer": (
            "⚠️ EMERGENCY: This AI assessment is NOT a substitute for emergency medical care. "
            "Call 112 or your local emergency number immediately."
        ),
    }


# ─── Node 2b: Analyze conditions ─────────────────────────────────────────────

async def analyze_conditions_node(state: SymptomState) -> SymptomState:
    """
    Analyzes symptom pattern and identifies possible medical conditions.
    Updates: analysis, possible_conditions
    """
    sym_text = ", ".join(state["symptoms"])
    severity = state["severity"]

    prompt = f"""A patient with {severity} symptoms reports: {sym_text}

Provide a clinical-style analysis of this symptom pattern and list 5 possible medical conditions \
that could explain these symptoms (ordered from most to least likely).

Be informative but note this is not a diagnosis.

Respond with ONLY valid JSON (no markdown):
{{
  "analysis": "2-3 sentence clinical analysis of the symptom pattern and what it may suggest",
  "possible_conditions": ["most likely condition", "condition 2", "condition 3", "condition 4", "condition 5"]
}}"""

    try:
        raw = await _llm_call(prompt, temperature=0.3)
        data = json.loads(_strip_markdown_json(raw))
        return {
            **state,
            "analysis": data.get("analysis", ""),
            "possible_conditions": data.get("possible_conditions", []),
        }
    except Exception as e:
        logger.warning("analyze_conditions_node error: %s", e)
        sym_list = ", ".join(state["symptoms"])
        return {
            **state,
            "analysis": (
                f"Your reported symptoms ({sym_list}) require clinical evaluation for an accurate assessment. "
                "Multiple conditions can present with overlapping symptoms."
            ),
            "possible_conditions": [
                "Common viral infection",
                "Stress or fatigue-related condition",
                "Nutritional deficiency",
                "Environmental or allergic reaction",
                "Other — requires medical evaluation",
            ],
        }


# ─── Node 3: Generate recommendations ────────────────────────────────────────

async def generate_recommendations_node(state: SymptomState) -> SymptomState:
    """
    Generates personalised, severity-appropriate recommendations.
    Updates: recommendations, disclaimer
    """
    sym_text = ", ".join(state["symptoms"])
    severity = state["severity"]
    top_conditions = ", ".join(state["possible_conditions"][:3])

    urgency_note = (
        "The severity is SEVERE — prioritise doctor consultation within 24 hours."
        if severity == "severe"
        else "The severity is MODERATE — recommend seeing a doctor if symptoms persist beyond 48 hours."
        if severity == "moderate"
        else "The severity is MILD — self-care measures are appropriate unless symptoms worsen."
    )

    prompt = f"""Patient reported symptoms: {sym_text}
Severity level: {severity}
Top possible conditions: {top_conditions}
{urgency_note}

Generate exactly 5 specific, actionable health recommendations tailored to this patient's situation.
Include self-care steps, when to seek medical attention, and any red-flag warnings appropriate for {severity} severity.

Respond with ONLY valid JSON (no markdown):
{{"recommendations": "1. first recommendation\\n2. second recommendation\\n3. third recommendation\\n4. fourth recommendation\\n5. fifth recommendation"}}"""

    try:
        raw = await _llm_call(prompt, temperature=0.4)
        data = json.loads(_strip_markdown_json(raw))
        recs = data.get("recommendations", "")

        if severity in ("severe", "moderate"):
            disclaimer_prefix = (
                "⚠️ Given the severity of your symptoms, please consult a healthcare professional promptly. "
            )
        else:
            disclaimer_prefix = ""

        return {
            **state,
            "recommendations": recs,
            "disclaimer": (
                disclaimer_prefix
                + "This AI-powered analysis is for informational purposes only and does not constitute "
                "a medical diagnosis. Please consult a qualified healthcare professional for proper "
                "evaluation and treatment."
            ),
        }
    except Exception as e:
        logger.warning("generate_recommendations_node error: %s", e)
        return {
            **state,
            "recommendations": (
                "1. Rest adequately and stay well hydrated\n"
                "2. Monitor your symptoms and note any changes\n"
                "3. Use over-the-counter medication for symptom relief if appropriate\n"
                "4. Consult a doctor if symptoms persist or worsen\n"
                "5. Maintain a symptom diary to share with your healthcare provider"
            ),
            "disclaimer": (
                "This AI analysis is for informational purposes only. "
                "Please consult a healthcare professional for proper evaluation."
            ),
        }


# ─── Conditional router ───────────────────────────────────────────────────────

def _route_by_severity(state: SymptomState) -> str:
    """Route to emergency fast-path or standard analysis based on triage."""
    return "emergency" if state.get("needs_emergency") else "analyze"


# ─── Build and compile the graph ─────────────────────────────────────────────

def _build_graph() -> StateGraph:
    wf = StateGraph(SymptomState)

    wf.add_node("assess", assess_severity_node)
    wf.add_node("emergency", emergency_response_node)
    wf.add_node("analyze", analyze_conditions_node)
    wf.add_node("recommend", generate_recommendations_node)

    wf.set_entry_point("assess")

    # After assess: route to emergency fast-path OR normal analysis
    wf.add_conditional_edges(
        "assess",
        _route_by_severity,
        {"emergency": "emergency", "analyze": "analyze"},
    )

    # Normal path: analyze → recommend → END
    wf.add_edge("analyze", "recommend")
    wf.add_edge("recommend", END)

    # Emergency path: emergency → END (no further nodes needed)
    wf.add_edge("emergency", END)

    return wf.compile()


# Compiled graph singleton — created once at import time
_graph = _build_graph()


# ─── Public API ───────────────────────────────────────────────────────────────

async def analyze_symptoms_with_langgraph(symptoms: List[str]) -> dict:
    """
    Run the LangGraph 4-node symptom analysis pipeline.

    Returns a dict with: symptoms, severity, analysis, possible_conditions,
    recommendations, disclaimer.
    """
    initial_state: SymptomState = {
        "symptoms": symptoms,
        "severity": "moderate",
        "needs_emergency": False,
        "analysis": "",
        "possible_conditions": [],
        "recommendations": "",
        "disclaimer": "",
    }

    try:
        result = await _graph.ainvoke(initial_state)
        return {
            "symptoms": result["symptoms"],
            "severity": result["severity"],
            "analysis": result["analysis"],
            "possible_conditions": result["possible_conditions"],
            "recommendations": result["recommendations"],
            "disclaimer": result["disclaimer"],
        }
    except Exception as e:
        logger.error("LangGraph pipeline error: %s", str(e)[:300])
        return _fallback_result(symptoms)


def _fallback_result(symptoms: List[str]) -> dict:
    sym_list = ", ".join(symptoms)
    return {
        "symptoms": symptoms,
        "severity": "unknown",
        "analysis": (
            f"You reported: {sym_list}. "
            "Please consult a healthcare professional for proper evaluation."
        ),
        "possible_conditions": [
            "Common viral infection",
            "Stress or fatigue",
            "Nutritional deficiency",
            "Environmental factors",
            "Other — requires evaluation",
        ],
        "recommendations": (
            "1. Rest and stay hydrated\n"
            "2. Monitor your symptoms\n"
            "3. Consult a doctor if symptoms persist\n"
            "4. Take OTC medication for relief if appropriate\n"
            "5. Keep a symptom diary"
        ),
        "disclaimer": (
            "This AI analysis is for informational purposes only. "
            "Please consult a healthcare professional."
        ),
    }
