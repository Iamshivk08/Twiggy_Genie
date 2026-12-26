# 🍃 TWIGGY GENIE
### AI-Powered Food Delivery Ecosystem

**An intelligent food discovery and ordering platform combining AI assistance, personalized food recommendations, restaurant discovery, cart management, and online payment integration.**

<p align="center">
  <a href="https://github.com/Iamshivk08/Twiggy_Genie">GitHub Repository</a> ·
  <a href="http://127.0.0.1:8000/docs">Local API Documentation</a>
</p>

---

## 🚀 Project Overview

Twiggy Genie is a full-stack food delivery application designed to make food discovery and ordering more interactive and personalized.

The platform combines a React frontend with a Python FastAPI backend. It includes an AI-powered food assistant, restaurant and dish discovery, dietary and budget-based recommendations, cart and order workflows, and Razorpay payment integration.

The project focuses on building a practical application with separate frontend, backend, datasets, and MCP server components.

## ✨ Key Features

### 🤖 AI Food Assistant
- Gemini API integration for conversational food assistance.
- Food-related questions and recommendations.
- A dedicated Genie chat interface.

### 🍽️ Food and Restaurant Discovery
- Restaurant and dish discovery.
- Food catalogue backed by structured datasets.
- Food information including price, rating, dietary type, and allergens.

### 🎯 Personalized Recommendations
- Dietary preference filtering.
- Budget-based dish filtering.
- Allergen-aware filtering.
- Higher-rated matching dishes prioritized.

### 🛒 Cart and Ordering
- User registration and login.
- Add and manage cart items.
- Order creation and order workflow.
- Backend API integration.

### 💳 Payment Integration
- Razorpay payment gateway integration.
- Payment order creation and verification endpoints.
- Test-mode integration for development.

### 🔌 MCP Server Structure
- Separate `mcp_server/` directory.
- Dedicated server and tools structure.
- MCP SDK setup.
- Tool implementation and integration are being developed separately from the main FastAPI application.

---

## 🖥️ Project Demo

**Screen recording:** Twiggy Genie application walkthrough.

The recording demonstrates the application interface, authentication screen, food discovery homepage, Genie assistant interface, cart workflow, checkout screen, and backend API activity.

After adding the recording to the repository, use this link:

[▶ Watch Twiggy Genie Demo](assets/twiggy-genie-demo.mp4)

> Place the supplied screen recording inside the repository's `assets/` directory using the filename `twiggy-genie-demo.mp4`.

---

## 🏗️ System Architecture

```text
                 USER
                   |
                   v
          REACT + VITE FRONTEND
                   |
                AXIOS API
                   |
                   v
           FASTAPI BACKEND
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   AUTH API     FOOD APIs   ORDER APIs
       |           |           |
       +-----------+-----------+
                   |
                   v
             DATABASE
                   |
       +-----------+-----------+
       |                       |
       v                       v
  GEMINI AI              RAZORPAY
  ASSISTANT              PAYMENTS

           SEPARATE MCP SERVER
             mcp_server/
                   |
             MCP TOOLS
```

---

## 🧰 Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Icons | Lucide React |
| API communication | Axios |
| Backend | Python, FastAPI |
| Database layer | SQLAlchemy |
| Database | SQLite by default; configurable through `DATABASE_URL` |
| AI integration | Google Gemini API |
| Payment gateway | Razorpay |
| API documentation | Swagger UI, ReDoc |
| MCP | Model Context Protocol Python SDK |

---

## 📂 Project Structure

```text
Twiggy-Genie/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── cart.py
│   │   │   ├── chat.py
│   │   │   ├── dishes.py
│   │   │   ├── orders.py
│   │   │   ├── payments.py
│   │   │   ├── recommendations.py
│   │   │   └── restaurants.py
│   │   ├── services/
│   │   ├── database.py
│   │   └── main.py
│   │
│   └── __init__.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── mcp_server/
│   ├── tools/
│   ├── server.py
│   ├── requirements.txt
│   ├── README.md
│   └── __init__.py
│
├── data/
│   ├── dishes.csv
│   ├── dishes.json
│   ├── intents.json
│   ├── restaurants.csv
│   └── restaurants.json
│
├── assets/
│   └── twiggy-genie-demo.mp4
│
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## ⚙️ Prerequisites

Install the following before running the project:

- Python 3.10 or later, compatible with the installed dependencies.
- Node.js and npm.
- Git.
- A Google Gemini API key.
- Razorpay test credentials for payment testing.

---

## 🔧 Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Iamshivk08/Twiggy_Genie.git
cd Twiggy_Genie
```

### 2. Configure the backend

Create and activate a Python virtual environment.

**Windows PowerShell:**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
pip install google-genai
```

### 3. Configure environment variables

Create a `.env` file in the project root using `.env.example`.

```env
GEMINI_API_KEY=your_gemini_api_key

RAZORPAY_KEY_ID=your_razorpay_test_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret

JWT_SECRET_KEY=your_secure_random_secret

# Optional: defaults to SQLite
DATABASE_URL=sqlite:///./twiggy.db
```

**Security:** Never commit `.env`, API keys, payment secrets, or private credentials to GitHub.

### 4. Start the FastAPI backend

From the project root:

```powershell
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend:

```text
http://127.0.0.1:8000
```

Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

ReDoc:

```text
http://127.0.0.1:8000/redoc
```

Health check:

```text
http://127.0.0.1:8000/health
```

### 5. Start the React frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend:

```text
http://localhost:5173
```

---

## 🔌 Backend API Modules

| Module | Responsibility |
|---|---|
| Authentication | Registration, login, user authentication |
| Dishes | Food catalogue and dish information |
| Restaurants | Restaurant information |
| Cart | Cart operations |
| Orders | Order management |
| Recommendations | Personalized dish filtering |
| Chat | AI food assistant |
| Payments | Razorpay payment workflows |

For available endpoints and request schemas, use the Swagger documentation.

---

## 🧠 Recommendation Logic

The recommendation service considers:

1. Dietary preference.
2. User budget.
3. Allergen restrictions.
4. Dish ratings.

Matching dishes are filtered and sorted by rating.

## 🔐 Security Considerations

- Store credentials in environment variables.
- Never expose payment secrets in frontend code.
- Keep `.env`, local databases, virtual environments, and dependency folders out of Git.
- Validate payment verification on the backend.
- Use secure authentication and deployment settings.

---

## ☁️ Deployment Architecture

The intended deployment architecture is:

| Service | Deployment option |
|---|---|
| React frontend | Vercel |
| FastAPI backend | Render or another Python hosting platform |
| Production database | Managed PostgreSQL |
| AI service | Gemini API |
| Payments | Razorpay |

Production deployment requires configuring the frontend API URL, backend CORS origins, environment variables, and persistent database storage.

**Live deployment URL:** To be added after deployment.

---

## 🧪 Project Testing

The screen recording demonstrates the frontend and backend workflow. Before production release, test:

- Registration and login.
- Restaurant and dish loading.
- AI assistant responses.
- Recommendation filtering.
- Cart operations.
- Order creation and status.
- Razorpay test payments and verification.
- Frontend-to-backend communication.

---

## 🎯 Project Objective

Twiggy Genie explores how AI assistance and full-stack application development can improve the digital food ordering experience.

The project brings together frontend engineering, backend API development, database integration, AI service integration, payment workflows, and a separate MCP server structure.

---

## 👨‍💻 Developer

**Bala Siva**

- GitHub: https://github.com/Iamshivk08
- LinkedIn: https://www.linkedin.com/in/bala-siva-katam-779129314

---

## 📌 Project Status

The core application and demonstrated workflows are under active development. The MCP server is maintained as a separate component, and production deployment and end-to-end verification remain important next steps.

**Built with curiosity, engineering, and a focus on practical AI-powered experiences.**
