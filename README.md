# Career-Discovery-Voice-Based-AI-Conversation
AI-powered platform that will help high school students understand different career streams, job possibilities in different industries, skills needed, and how to plan their academic and application journey accordingly. 

# Ivy.ai — AI-Powered Career Discovery Platform

A full-stack, voice-enabled AI application that conducts structured career discovery conversations and generates personalized career recommendations, insights, and reports.

---

## Overview

Ivy.ai is a voice-based AI career assistant designed to guide students through a structured, multi-phase conversation to understand their interests, strengths, and preferences.

The system uses a large language model to:

* Conduct intelligent conversations
* Build a dynamic user profile in real time
* Recommend suitable career paths
* Generate detailed career insights and reports

The entire process is automated and removes the need for traditional form-based career guidance.

---

## Core Features

* Real-time voice and text interaction
* Structured multi-phase AI conversation
* Dynamic profile building during conversation
* Automatic career recommendations with match scores
* Personalized career deep-dive analysis
* Statement of Purpose (SOP) generation
* PDF report generation with charts
* Job and opportunity discovery
* Session-based conversation memory

---

## Tech Stack

### Backend

* Python
* FastAPI
* Pydantic
* Google Gemini (LLM)

### Frontend

* React.js
* JavaScript, HTML, CSS
* Web Speech API

### Additional Services

* DuckDuckGo Search API
* JSearch API
* FPDF
* Matplotlib

---

## System Architecture

User (Voice/Text)
→ Frontend (React + Web Speech API)
→ FastAPI Backend
→ Gemini LLM (Conversation + Reasoning)
→ Profile Extraction + Career Matching
→ Response (Text + Voice)
→ PDF / Insights / Jobs

---

## Backend Architecture

### Entry Point

`main.py`

* Initializes FastAPI application
* Registers routers:

  * `/api/chat`
  * `/api/career`
  * `/api/jobs`
* Configures CORS

---

### Routers

#### Chat (`/api/chat`)

* `POST /start` — start conversation
* `POST /message` — handle user input
* `POST /profile/update` — update profile and career matches

#### Career (`/api/career`)

* `/explore` — career insights
* `/detail` — personalized career breakdown
* `/generate-sop` — SOP generation
* `/download-report` — PDF report

#### Jobs (`/api/jobs`)

* `/search` — job listings
* `/opportunities` — student opportunities
* `/opportunity-types` — categories

---

### Services

#### conversation_store.py

* Manages session data in memory
* Stores:

  * chat history
  * user profile
  * conversation state
  * career suggestions
* Handles profile merging and completeness scoring

---

#### gemini_service.py

* Handles all LLM interactions
* Features:

  * model fallback
  * API key rotation
  * quota handling
  * response caching
  * JSON repair

---

#### report_service.py

* Generates multi-page PDF reports
* Includes:

  * profile summary
  * charts (pie + bar)
  * career recommendations

---

### Data Models

Defined in `schemas/profile_models.py`

* `ConversationState`
* `AgentReasoning`
* `CareerSuggestion`
* `LiveProfileData`

---

### Prompt Engineering

Located in `utils/prompts.py`

* Defines conversation flow and structure
* Extracts structured profile data
* Generates career suggestions

---

## Frontend Architecture

### Core Component

`ChatInterface.jsx`

* Manages:

  * conversation state
  * API calls
  * profile updates

---

### Components

#### SidePanel.jsx

* Displays profile, career matches, and session notes

#### CareerSuggestions.jsx

* Shows ranked career matches

#### CareerDetailModal.jsx

* Displays detailed career insights

#### VoiceOrb.jsx

* Handles voice interaction UI

---

### Speech Handling

#### useSpeechToText.js

* Converts voice input to text
* Handles silence detection

#### useTextToSpeech.js

* Converts responses to speech
* Prevents microphone feedback

---

### API Layer

`services/api.js`

* Centralized API communication using axios

---

### Styling

`App.css`

* CSS variables for theming
* Supports dark and light modes

---

## Conversation Flow

1. User starts session
2. AI initiates conversation
3. User responds via voice or text
4. AI processes input and updates state
5. Profile updates periodically
6. Career suggestions generated dynamically
7. User explores careers or downloads report

---

## Installation and Setup

### Clone Repository

```
git clone https://github.com/Shaileja06/Career-Discovery-Voice-Based-AI-Conversation.git
cd Career-Discovery-Voice-Based-AI-Conversation
```

---

### Backend Setup

```
cd backend
pip install -r requirements.txt
```

Create `.env` file:

```
GOOGLE_API_KEY=your_key
GOOGLE_API_KEY_2=your_key
JSEARCH_API_KEY=your_key
```

Run server:

```
uvicorn main:app --reload
```

---

### Frontend Setup

```
cd frontend
npm install
npm start
```

---

## Key Capabilities

* Multi-turn conversational reasoning
* Structured profile extraction from dialogue
* Automatic career inference
* Personalized recommendations
* Real-time interaction

---

## Future Improvements

* Database integration (Redis / PostgreSQL)
* User authentication
* Multi-language support
* Advanced analytics dashboard
* Mobile application

---
