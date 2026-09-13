# AI Procurement Copilot

AI Procurement Copilot is an AI-powered procurement management SaaS designed for SMBs, manufacturing companies, healthcare facilities, and educational institutions. It streamlines purchasing, vendor management, RFQ bidding, AI quote comparison matrices, contract risk auditing, and procurement decision-making.

---

## 🌟 Key Features

1. **Role-Based Multi-Tenant Procurement Hub**: Tenant isolation via `TenantBaseModel` with explicit Organization memberships, role-based approval limits, and dynamic organization switching.
2. **PAAL AI Governance Engine**: Procurement AI Action Level classification (Levels 0–5) with Level 5 Financial Hard-Stops (strict disbursement protection) and Level 4 staged `AIActionProposal`s with human confirmation gates.
3. **Interactive AI Copilot & Staged Proposals**: Natural language assistant in plain English that generates staged action proposals with live 30-min TTL timers and in-chat confirmation/rejection.
4. **Enterprise Audit & Compliance Ledger**: Immutable `AuditEvent` ledger tracking Human, AI Agent, and System activity with correlation IDs and PII redaction logging.
5. **Vendor Management & AI Scores**: Vendor directory with verified GST/Tax IDs and automated AI quality & delivery scores.
6. **Purchase Request & RFQ Pipeline**: Requisition workflow with priority flags, budget estimators, and RFQ dispatch.
7. **AI Multi-Criteria Quote Comparison**: Evaluates submitted quotations across price, delivery lead time, warranty, payment terms, and commercial risk factors.
8. **Contract Risk Audit Studio**: Detects missing indemnity/delay penalty clauses and highlights legal risk scores.

---

## 🚀 How to Run Locally

### Quick Start (One-Click)
Double-click `start_dev.bat` or run in terminal:
```cmd
start_dev.bat
```

### Manual Start

#### 1. Backend (Django REST Framework)
```bash
cd backend
.\.venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```
- API Base: `http://127.0.0.1:8000/api/v1/`
- Admin Panel: `http://127.0.0.1:8000/admin/` (Login: `admin@apexprocure.com` / `admin123`)

#### 2. Frontend (React + Vite)
```bash
cd frontend
npm run dev
```
- Web Application: `http://localhost:3000/`

---

## 📁 Repository Structure

```
ai-procurement-copilot/
├── backend/
│   ├── config/              # Django Settings & Root URLs
│   ├── apps/
│   │   ├── accounts/        # Custom User & Role Auth
│   │   ├── vendors/         # Vendor & Category Models
│   │   ├── procurement/     # PR, RFQ & Purchase Orders
│   │   ├── quotations/      # Vendor PDF Quotes & Extraction
│   │   ├── contracts/       # Contract Storage & Analysis
│   │   ├── ai_engine/       # Multi-criteria Quote Matrix & Copilot RAG
│   │   └── dashboard/       # Spend Metrics & Analytics APIs
│   ├── seed_data.py         # Database Seeding Script
│   └── manage.py
└── frontend/
    ├── src/
    │   ├── components/      # Glassmorphic Layout (Header, Sidebar)
    │   ├── context/         # Auth & Role Switcher Context
    │   ├── pages/           # Dashboard, Vendors, PRs, RFQs, AI Quote Matrix, Contract Audit, Copilot Chat
    │   └── services/        # API Client Services
    └── package.json
```
