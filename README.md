# MediAI - AI Integrated Healthcare Portal

A full-stack healthcare web application that combines AI assistance with real medical workflows. Patients can chat with an AI health assistant, get symptom analysis powered by LangGraph, book appointments, track health metrics, and chat live with their doctors.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [AI Pipeline Details](#ai-pipeline-details)
- [Database Schema](#database-schema)
- [Security](#security)
- [Demo Accounts](#demo-accounts)
- [License](#license)

---

## Features

### AI Layer

- Conversational Health Assistant using a LangChain LCEL pipeline with ChatPromptTemplate, ChatGoogleGenerativeAI, and StrOutputParser. Supports full multi-turn conversation history.
- LangGraph Symptom Analysis with a 4-node stateful pipeline. Node 1 classifies urgency as mild, moderate, severe, or emergency. Emergency symptoms are routed to a fast-path node that returns instant guidance without an LLM call. Non-emergency symptoms pass through condition analysis and recommendation generation nodes.
- Automatic Gemini model fallback on quota exhaustion: gemini-2.5-flash, gemini-2.0-flash, gemini-2.5-flash-lite, gemini-flash-latest.

### Authentication

- JWT-based login with bcrypt password hashing
- Google OAuth 2.0 one-click sign-in
- Role-based access control: Patient and Doctor
- Protected routes on both frontend and backend

### Patient Features

- AI Chat with a 24/7 LangChain health assistant
- Symptom Checker with animated LangGraph pipeline progress and colour-coded severity badge
- Find and book doctors by name or specialty, view star ratings, pick time slots, pay via Razorpay
- View appointments with live WebSocket chat per appointment and post-visit star rating
- View prescriptions issued by doctors
- Health Metrics Tracker to log blood pressure, heart rate, glucose, weight, BMI, temperature, and oxygen saturation with recharts line charts
- Health Profile to manage medical history, allergies, blood group, and emergency contacts

### Doctor Features

- Appointment manager with accept, complete, and cancel actions plus inline chat
- Set weekly recurring availability slots
- Write and publish community health articles
- Reviews dashboard with star breakdown and patient review list

### Real-time Chat

- WebSocket rooms scoped per appointment
- JWT authentication via query parameter
- Full message history loaded on connect
- ConnectionManager singleton handles all active rooms

### Payments

- Razorpay test-mode integration
- Order created on the backend, signature verified server-side on callback

### Dark Mode

- Full dark variant Tailwind classes across every page and component
- ThemeProvider context with localStorage persistence
- Respects OS prefers-color-scheme as the default
- Sun and Moon toggle button in the Navbar

### Email Notifications

- SMTP email service for appointment confirmations

---

## Tech Stack

### Backend

| Package | Version | Purpose |
| --- | --- | --- |
| fastapi | 0.104 or higher | REST API and WebSockets |
| sqlalchemy | 2.0 or higher | ORM |
| alembic | 1.13 or higher | Database migrations |
| langchain | 0.3 or higher | LLM orchestration |
| langchain-google-genai | 2.0 or higher | Gemini LLM integration |
| langgraph | 0.2 or higher | Stateful AI agent workflows |
| python-jose | 3.3 or higher | JWT tokens |
| passlib bcrypt | 1.7 or higher | Password hashing |
| razorpay | 1.4 or higher | Payment processing |
| psycopg2-binary | 2.9 or higher | PostgreSQL driver |

### Frontend

| Package | Purpose |
| --- | --- |
| react 18 | UI framework |
| vite 5 | Build tool |
| tailwindcss 3 | Utility CSS with dark mode support |
| shadcn/ui | Accessible component library |
| @react-oauth/google | Google OAuth |
| recharts | Health metric charts |
| lucide-react | Icons |
| axios | HTTP client |

### Infrastructure

| Service | Purpose |
| --- | --- |
| PostgreSQL 15 | Primary database |
| Docker and Docker Compose | Container orchestration |
| Nginx | Reverse proxy |

---

## Project Structure

```
Ai_Integrated_HealthCare_Portal/
    docker-compose.yml
    nginx/
        nginx.conf
    backend/
        Dockerfile
        requirements.txt
        .env
        app/
            main.py
            core/
                config.py
                database.py
                security.py
            models/
                user.py
                appointment.py
                prescription.py
                availability.py
                article.py
                review.py
                health_metric.py
                message.py
            schemas/
                auth.py
                user.py
                appointment.py
                prescription.py
                article.py
                review.py
                health_metric.py
                message.py
            api/
                deps.py
                routes/
                    auth.py
                    users.py
                    appointments.py
                    prescriptions.py
                    availability.py
                    articles.py
                    reviews.py
                    health_metrics.py
                    chat.py
                    ai.py
                    contact.py
            services/
                langchain_service.py
                langgraph_service.py
                connection_manager.py
                email_service.py
                ai_service.py
    frontend/
        package.json
        vite.config.js
        tailwind.config.js
        src/
            App.jsx
            main.jsx
            index.css
            context/
                AuthContext.jsx
                ThemeContext.jsx
            services/
                api.js
            components/
                Navbar.jsx
                Footer.jsx
                ui/
            pages/
                Home.jsx
                Doctors.jsx
                Articles.jsx
                Login.jsx
                Signup.jsx
                Profile.jsx
                About.jsx
                Contact.jsx
                dashboard/
                    PatientDashboard.jsx
                    DoctorDashboard.jsx
```

---

## Getting Started

### Prerequisites

- Docker and Docker Compose (recommended), or Node.js 20, Python 3.12, and PostgreSQL 15
- A free Google Gemini API key from https://aistudio.google.com/apikey
- Optional: Razorpay test keys from https://dashboard.razorpay.com
- Optional: Google OAuth Client ID from https://console.cloud.google.com

### Option A - Docker Compose

```bash
git clone https://github.com/your-username/Ai_Integrated_HealthCare_Portal.git
cd Ai_Integrated_HealthCare_Portal

# Copy and edit the environment file
cp backend/.env.example backend/.env

# Start all services
docker-compose up --build
```

Services after startup:

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| Via Nginx | http://localhost:80 |

### Option B - Manual Setup

**Step 1 - Start the database**

```bash
docker-compose up db -d
```

**Step 2 - Backend**

```bash
cd backend

python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
# Edit .env with your API keys

alembic upgrade head

uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Step 3 - Frontend**

```bash
cd frontend

npm install

# Optional: add Google OAuth client ID
echo "VITE_GOOGLE_CLIENT_ID=your-client-id" > .env.local

npm run dev
```

The frontend will be available at http://localhost:3000.

---

## Environment Variables

Create a file at `backend/.env` with the following values:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/HealthCarePortal

SECRET_KEY=your-secret-key-minimum-32-characters

GEMINI_API_KEY=your-gemini-api-key

GOOGLE_CLIENT_ID=your-google-oauth-client-id

RAZORPAY_KEY_ID=rzp_test_xxxx
RAZORPAY_KEY_SECRET=xxxx

EMAIL_USERNAME=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

Create a file at `frontend/.env.local` (optional, for Google OAuth):

```
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

---

## API Reference

Full interactive documentation is available at http://localhost:8000/docs

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | /api/auth/register | Create patient or doctor account |
| POST | /api/auth/login | Get JWT token |
| POST | /api/auth/google | Google OAuth login |
| GET | /api/users/doctors | List doctors with search and specialty filter |
| GET | /api/users/me | Get current user profile |
| PUT | /api/users/me | Update profile |
| POST | /api/appointments | Book appointment |
| GET | /api/appointments | List my appointments |
| PUT | /api/appointments/{id} | Update appointment status |
| POST | /api/prescriptions | Doctor creates prescription |
| GET | /api/prescriptions | Get prescriptions |
| GET | /api/availability/{doctor_id} | Get doctor available slots |
| POST | /api/availability | Set weekly availability |
| GET | /api/articles | List articles with category filter |
| POST | /api/articles | Create article |
| DELETE | /api/articles/{id} | Delete article |
| POST | /api/reviews | Patient rates doctor |
| GET | /api/reviews/doctor/{id} | Get doctor reviews |
| GET | /api/reviews/doctor/{id}/summary | Star rating breakdown |
| GET | /api/reviews/bulk-summaries | Ratings for multiple doctors |
| POST | /api/health-metrics | Log a health metric |
| GET | /api/health-metrics | Get my metrics |
| DELETE | /api/health-metrics/{id} | Delete a metric entry |
| GET | /api/chat/{appt_id}/history | Chat message history |
| WS | /api/chat/{appt_id}/ws?token=JWT | Real-time WebSocket chat |
| POST | /api/ai/chat | LangChain health assistant |
| POST | /api/ai/symptoms | LangGraph symptom analysis |
| GET | /api/ai/graph-info | LangGraph pipeline metadata |
| GET | /api/ai/health-tips | Daily health tips |
| POST | /api/contact | Contact form submission |

---

## AI Pipeline Details

### LangChain Chat

The chat endpoint uses an LCEL pipeline:

```
ChatPromptTemplate (system + history + user message)
    |
ChatGoogleGenerativeAI (gemini-2.5-flash with fallback)
    |
StrOutputParser
    |
string response
```

The system prompt positions HealthAI as an empathetic assistant that provides evidence-based information, recommends professional consultation, and escalates emergencies.

### LangGraph Symptom Analysis

The symptom endpoint runs a compiled StateGraph with four nodes:

```
Input: list of symptom strings

Node 1 - assess_severity
    Gemini classifies urgency as mild, moderate, severe, or emergency
    Sets needs_emergency flag

    If needs_emergency is true:
        Node 2a - emergency_response
            Returns instant emergency guidance without an LLM call
            Ends the graph

    If needs_emergency is false:
        Node 2b - analyze_conditions
            Gemini identifies 5 possible medical conditions
            Provides 2-3 sentence clinical analysis

        Node 3 - generate_recommendations
            Gemini generates 5 personalised action steps
            Calibrated to the severity level
            Ends the graph

Output: severity, analysis, possible_conditions, recommendations, disclaimer
```

---

## Database Schema

**users** - stores both patients and doctors with a role field

**appointments** - links patient to doctor, tracks status (pending, confirmed, completed, cancelled), stores payment info

**prescriptions** - doctor-issued, linked to a specific appointment

**doctor_availability** - weekly recurring time slots per doctor

**articles** - community health content, author can be patient or doctor

**reviews** - one review per completed appointment, rating 1 to 5

**health_metrics** - time-series health data per patient, supports 9 metric types

**messages** - chat messages per appointment, used by WebSocket and REST history endpoint

---

## Security

- Passwords hashed with bcrypt, never stored in plaintext
- JWTs signed with HS256 algorithm, stored in memory on the client
- WebSocket connections require a valid JWT passed as a query parameter
- SQL injection prevented through SQLAlchemy ORM parameterised queries
- CORS restricted to known frontend origins (localhost 3000, 3001, 5173)
- All request bodies validated through Pydantic schemas
- Razorpay payment signature verified server-side before confirming any order

---

## Demo Accounts

After starting the application with seed data:

| Role | Email | Password |
| --- | --- | --- |
| Patient | Register on the signup page | Your choice |
| Doctor | dr.priya.sharma@hospital.com | Doctor@123 |
| Doctor | Any seeded doctor email | Doctor@123 |

22 doctors are pre-seeded across specialties including General Medicine, Cardiology, Dermatology, Neurology, Orthopedics, Pediatrics, Psychiatry, Gynecology, Oncology, ENT, and Ophthalmology.

---

## License

MIT License. Free to use, modify, and distribute.


---

## ✨ Features

### 🤖 AI Layer (LangChain + LangGraph + Gemini)
- **Conversational Health Assistant** — multi-turn chat using a LangChain LCEL pipeline (`ChatPromptTemplate | ChatGoogleGenerativeAI | StrOutputParser`) with full conversation history and automatic Gemini model fallback on quota exhaustion
- **LangGraph Symptom Analysis Pipeline** — 4-node stateful graph:
  ```
  [assess_severity] ──► emergency=true  ──► [emergency_response] ──► END
                    └──► emergency=false ──► [analyze_conditions]
                                                      │
                                          [generate_recommendations] ──► END
  ```
  - Node 1 classifies urgency: **mild / moderate / severe / emergency**
  - Emergency fast-path skips LLM calls for instant life-saving guidance
  - Node 2 identifies 5 possible conditions from symptom pattern
  - Node 3 generates 5 personalised, severity-calibrated action steps
- **Model Cascade Fallback** — `gemini-2.5-flash` → `gemini-2.0-flash` → `gemini-2.5-flash-lite` → `gemini-flash-latest`

### 👤 Authentication & Roles
- JWT-based login with bcrypt password hashing
- **Google OAuth 2.0** one-click sign-in
- Role-based access control: **Patient** and **Doctor**
- Protected routes on both frontend and backend

### 🩺 Patient Features
- **AI Chat** — LangChain multi-turn health assistant (24/7)
- **Symptom Checker** — LangGraph pipeline with animated step progress and colour-coded severity badge
- **Find & Book Doctors** — search by name / specialty, view star ratings, pick time slots, pay via Razorpay
- **Appointments** — view all bookings, live WebSocket chat with doctor, rate completed visits
- **Prescriptions** — view prescriptions issued by doctors
- **Health Metrics Tracker** — log BP, heart rate, glucose, weight, BMI, temperature, oxygen saturation; interactive recharts LineChart per metric
- **Health Profile** — medical history, allergies, blood group, emergency contacts

### 🧑‍⚕️ Doctor Features
- **Appointment Manager** — accept / complete / cancel bookings, inline chat per appointment
- **Set Availability** — weekly recurring time slots
- **Write Articles** — publish health articles visible to the community
- **Reviews Dashboard** — star breakdown and patient review list

### 💬 Real-time Chat
- WebSocket rooms scoped per appointment
- JWT authentication via query param (`?token=...`)
- Full message history loaded on connect
- Online/offline awareness via `ConnectionManager` singleton

### 💳 Payments
- Razorpay test-mode integration
- Order creation on the backend, verification on payment callback

### 🌙 Dark Mode
- Full `dark:` Tailwind class coverage across every page and component
- `ThemeProvider` context with `localStorage` persistence
- Respects OS `prefers-color-scheme` as default
- Sun/Moon toggle in the Navbar

### 📧 Email Notifications
- SMTP email service for appointment confirmations

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                     Nginx (port 80)                  │
│              reverse proxy / static serve            │
└────────────────────┬────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼───────┐       ┌─────────▼─────────┐
│  React + Vite │       │   FastAPI backend  │
│   port 3000   │◄─────►│     port 8000      │
│   Tailwind    │  REST │  SQLAlchemy + JWT  │
│   shadcn/ui   │  WS   │  LangChain/Graph   │
└───────────────┘       └─────────┬──────────┘
                                  │
                    ┌─────────────┼──────────────┐
                    │             │              │
            ┌───────▼──┐  ┌──────▼─────┐  ┌────▼───────┐
            │ PostgreSQL│  │Google Gemini│  │  Razorpay  │
            │  port 5432│  │  (via API) │  │  Payments  │
            └──────────┘  └────────────┘  └────────────┘
```

---

## 🗂️ Project Structure

```
Ai_Integrated_HealthCare_Portal/
├── docker-compose.yml
├── nginx/
│   └── nginx.conf
│
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env                          # secrets (not committed)
│   └── app/
│       ├── main.py                   # FastAPI app, CORS, router mounts
│       ├── core/
│       │   ├── config.py             # Pydantic settings
│       │   ├── database.py           # SQLAlchemy engine + session
│       │   └── security.py           # JWT creation & verification
│       ├── models/                   # SQLAlchemy ORM models
│       │   ├── user.py
│       │   ├── appointment.py
│       │   ├── prescription.py
│       │   ├── availability.py
│       │   ├── article.py
│       │   ├── review.py
│       │   ├── health_metric.py
│       │   └── message.py
│       ├── schemas/                  # Pydantic request/response schemas
│       │   └── ...
│       ├── api/
│       │   ├── deps.py               # get_current_user dependency
│       │   └── routes/
│       │       ├── auth.py
│       │       ├── users.py
│       │       ├── appointments.py
│       │       ├── prescriptions.py
│       │       ├── availability.py
│       │       ├── articles.py
│       │       ├── reviews.py
│       │       ├── health_metrics.py
│       │       ├── chat.py           # REST history + WebSocket
│       │       ├── ai.py             # AI endpoints
│       │       └── contact.py
│       └── services/
│           ├── langchain_service.py  # LangChain LCEL chat pipeline
│           ├── langgraph_service.py  # LangGraph symptom analysis graph
│           ├── connection_manager.py # WebSocket room manager
│           ├── email_service.py      # SMTP notifications
│           └── ai_service.py        # compatibility shim
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js            # darkMode: ['class']
    └── src/
        ├── App.jsx                   # Router + ThemeProvider + AuthProvider
        ├── main.jsx
        ├── index.css                 # CSS variables (light + dark)
        ├── context/
        │   ├── AuthContext.jsx
        │   └── ThemeContext.jsx      # Dark mode context + hook
        ├── services/
        │   └── api.js                # Axios API client (all endpoints)
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Footer.jsx
        │   └── ui/                   # shadcn/ui components
        └── pages/
            ├── Home.jsx
            ├── Doctors.jsx
            ├── Articles.jsx
            ├── Login.jsx
            ├── Signup.jsx
            ├── Profile.jsx
            ├── About.jsx
            ├── Contact.jsx
            └── dashboard/
                ├── PatientDashboard.jsx
                └── DoctorDashboard.jsx
```

---

## 🚀 Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended) — or Node.js 20+, Python 3.12+, PostgreSQL 15
- A free [Google Gemini API key](https://aistudio.google.com/apikey)
- (Optional) [Razorpay test keys](https://dashboard.razorpay.com/)
- (Optional) Google OAuth Client ID from [Google Cloud Console](https://console.cloud.google.com/)

---

### Option A — Docker Compose (easiest)

```bash
git clone https://github.com/your-username/Ai_Integrated_HealthCare_Portal.git
cd Ai_Integrated_HealthCare_Portal

# Create backend environment file
cp backend/.env.example backend/.env
# Edit backend/.env with your keys (see Environment Variables section)

docker-compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Via Nginx | http://localhost:80 |

---

### Option B — Manual Setup

#### 1. Database

```bash
# Start PostgreSQL (or use Docker just for the DB)
docker-compose up db -d
```

#### 2. Backend

```bash
cd backend

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (see Environment Variables below)
cp .env.example .env
# Edit .env with your values

# Run database migrations
alembic upgrade head

# Start the server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 3. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Create frontend env (optional — for Google OAuth)
echo "VITE_GOOGLE_CLIENT_ID=your-client-id" > .env.local

# Start dev server
npm run dev
```

Frontend will be available at **http://localhost:3000**

---

## 🔑 Environment Variables

Create `backend/.env`:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/HealthCarePortal

# Security
SECRET_KEY=your-secret-key-at-least-32-chars

# AI — get free key at https://aistudio.google.com/apikey
GEMINI_API_KEY=your-gemini-api-key

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your-google-oauth-client-id

# Razorpay (optional — test keys)
RAZORPAY_KEY_ID=rzp_test_xxxx
RAZORPAY_KEY_SECRET=xxxx

# Email notifications (optional)
EMAIL_USERNAME=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

Create `frontend/.env.local` (optional):

```env
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

---

## 📡 API Reference

Full interactive docs available at **http://localhost:8000/docs** (Swagger UI)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account (patient or doctor) |
| POST | `/api/auth/login` | Get JWT token |
| POST | `/api/auth/google` | Google OAuth login |
| GET | `/api/users/doctors` | List doctors with search/filter |
| POST | `/api/appointments` | Book appointment |
| GET | `/api/appointments` | List my appointments |
| POST | `/api/prescriptions` | Doctor creates prescription |
| GET | `/api/reviews/doctor/{id}` | Get doctor reviews |
| GET | `/api/reviews/doctor/{id}/summary` | Star breakdown |
| POST | `/api/health-metrics` | Log a health metric |
| GET | `/api/health-metrics` | Get my metrics (filterable) |
| GET | `/api/chat/{appt_id}/history` | Chat message history |
| WS | `/api/chat/{appt_id}/ws?token=JWT` | Real-time WebSocket chat |
| POST | `/api/ai/chat` | LangChain health assistant |
| POST | `/api/ai/symptoms` | LangGraph symptom analysis |
| GET | `/api/ai/graph-info` | LangGraph pipeline metadata |
| GET | `/api/ai/health-tips` | Daily health tips |

---

## 🧠 AI Pipeline Details

### LangChain Chat (`POST /api/ai/chat`)

```python
# LCEL pipeline
chain = ChatPromptTemplate.from_messages([
    SystemMessage(HEALTH_SYSTEM_PROMPT),
    MessagesPlaceholder("history"),
    ("human", "{message}"),
]) | ChatGoogleGenerativeAI(model="gemini-2.5-flash") | StrOutputParser()
```

### LangGraph Symptom Analysis (`POST /api/ai/symptoms`)

```
Input: ["fever", "headache", "fatigue"]
  │
  ▼
┌─────────────────────────────────────────────────────────────┐
│  Node 1: assess_severity                                     │
│  → Gemini classifies: mild / moderate / severe / emergency  │
└──────────────┬──────────────────────────────────────────────┘
               │
    ┌──────────▼──────────┐     ┌─────────────────────────┐
    │  needs_emergency     │     │  needs_emergency = false │
    │  = true              │     │                          │
    └──────────┬───────────┘     └──────────┬───────────────┘
               │                            │
    ┌──────────▼───────────┐   ┌────────────▼──────────────┐
    │  emergency_response  │   │  analyze_conditions       │
    │  (no LLM, instant)   │   │  → 5 possible conditions  │
    └──────────┬───────────┘   └────────────┬──────────────┘
               │                            │
              END               ┌───────────▼──────────────┐
                                │  generate_recommendations │
                                │  → 5 action steps        │
                                └───────────┬──────────────┘
                                            │
                                           END

Output: { severity, analysis, possible_conditions,
          recommendations, disclaimer }
```

---

## 🎨 UI Screenshots

> The app features a clean teal-branded design with full dark mode support.

| Page | Description |
|---|---|
| **Home** | Hero section with AI badge, features grid, CTA |
| **Doctors** | Searchable doctor cards with live star ratings |
| **Patient Dashboard** | 7-tab layout: AI Chat, Symptoms, Doctors, Appointments, Prescriptions, Metrics, Health Profile |
| **Doctor Dashboard** | 4-tab layout: Appointments, Articles, Availability, Reviews |
| **Symptom Checker** | Animated LangGraph pipeline progress + severity colour badge |
| **Health Metrics** | recharts line charts per metric type |

---

## 🛡️ Security

- Passwords hashed with **bcrypt** (never stored in plaintext)
- JWTs signed with `HS256`, short expiry, stored in memory (not localStorage)
- WebSocket connections authenticated via short-lived JWT token in query param
- SQL injection prevented via SQLAlchemy ORM parameterised queries
- CORS restricted to known frontend origins
- Input validation via Pydantic schemas on all endpoints
- Razorpay payment signature verified server-side before order confirmation

---

## 🧪 Demo Accounts

After running migrations and seed scripts:

| Role | Email | Password |
|---|---|---|
| Patient | Register freely | Your choice |
| Doctor | `dr.priya.sharma@hospital.com` | `Doctor@123` |
| Doctor | Any seeded doctor email | `Doctor@123` |

> 22 doctors are pre-seeded across all major specialties.

---

## 🗃️ Database Schema

```
users ──────────────────────────────────────────────────────────────────┐
  │                                                                      │
  ├─► appointments ──► prescriptions                                     │
  │        │                                                             │
  │        ├─► messages (WebSocket chat)                                 │
  │        └─► reviews (patient rates doctor)                            │
  │                                                                      │
  ├─► health_metrics (logged by patient)                                 │
  ├─► doctor_availability (weekly slots)                                 │
  └─► articles ◄──────────────────────────────────────────────────────┘
```

---

## 📦 Tech Stack & Key Dependencies

### Backend
| Package | Version | Purpose |
|---|---|---|
| `fastapi` | ≥0.104 | REST API + WebSockets |
| `sqlalchemy` | ≥2.0 | ORM |
| `alembic` | ≥1.13 | DB migrations |
| `langchain` | ≥0.3 | LLM orchestration framework |
| `langchain-google-genai` | ≥2.0 | Gemini LLM integration |
| `langgraph` | ≥0.2 | Stateful AI agent workflows |
| `python-jose` | ≥3.3 | JWT |
| `passlib[bcrypt]` | ≥1.7 | Password hashing |
| `razorpay` | ≥1.4 | Payment processing |

### Frontend
| Package | Version | Purpose |
|---|---|---|
| `react` | 18 | UI framework |
| `vite` | 5 | Build tool |
| `tailwindcss` | 3 | Utility CSS + dark mode |
| `shadcn/ui` | — | Accessible component library |
| `@react-oauth/google` | — | Google OAuth |
| `recharts` | — | Health metric charts |
| `lucide-react` | — | Icons |
| `axios` | — | HTTP client |

---

## 📄 License

MIT License — feel free to use, modify, and distribute.

---

## 🙋 Author

Built with ❤️ as a full-stack AI healthcare portfolio project.

If you found this useful, please ⭐ the repository!
