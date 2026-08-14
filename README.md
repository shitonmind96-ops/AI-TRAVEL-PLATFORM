# 🌍 TravelIQ — AI-Powered Smart Travel Intelligence Platform

> A production-ready, full-stack travel analytics platform with AI-powered spending insights, budget prediction, voice expense logging, and real-time collaboration.

![Tech Stack](https://img.shields.io/badge/Stack-React%20%7C%20Node.js%20%7C%20MongoDB-4f8ef7)

---

## 🚀 Features

| Feature | Status |
|---|---|
| JWT Authentication (Login/Register) | ✅ |
| Trip CRUD Management | ✅ |
| Real-time Expense Tracking | ✅ |
| AI-Based Spending Insights | ✅ |
| Predictive Budget Estimation | ✅ |
| Travel Timeline Visualization | ✅ |
| Document Upload (PDF/Images) | ✅ |
| Multi-user Shared Trips + Expense Splitting | ✅ |
| 🎤 Voice Input for Expense Logging | ✅ |
| Dashboard with Charts & Analytics | ✅ |
| Budget Alerts & Notifications | ✅ |
| Weather API Integration (+ Mock Fallback) | ✅ |
| Smart Recommendations System | ✅ |
| **BONUS: AI Trip Scorecard (Hackathon Feature)** | ✅ |

---

## 📁 Project Structure

```
travel-platform/
├── backend/
│   ├── controllers/      # Route handlers
│   ├── middleware/        # Auth, error handling
│   ├── models/            # Mongoose schemas
│   ├── routes/            # Express routes
│   ├── services/          # AI engine, weather service
│   ├── utils/             # Seed script
│   ├── uploads/           # File storage (auto-created)
│   ├── server.js
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/    # Shared + feature components
    │   ├── contexts/      # Auth context
    │   ├── pages/         # Route-level pages
    │   ├── services/      # Axios API layer
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    └── package.json
```

---

## ⚡ Local Development Setup

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier works)
- Git

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd travel-platform

# Install backend
cd backend
npm install

# Install frontend
cd ../frontend
npm install
```

### 2. Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/travel-platform?retryWrites=true&w=majority
JWT_SECRET=your_super_long_random_secret_key_at_least_32_characters
JWT_EXPIRE=7d
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
WEATHER_API_KEY=your_openweathermap_key_or_leave_blank_for_mock
```

### 3. Frontend Environment

```bash
cd frontend
cp .env.example .env
```

Edit `.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=TravelIQ
```

### 4. Seed Demo Data (Optional)

```bash
cd backend
npm run seed
# Demo users: alice@demo.com / demo123 and bob@demo.com / demo123
```

### 5. Run Development Servers

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Visit: **http://localhost:3000**

---

## ☁️ Production Deployment

### Step 1: MongoDB Atlas Setup

1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free M0 cluster
3. **Database Access** → Add user with password → Save credentials
4. **Network Access** → Add IP `0.0.0.0/0` (Allow from anywhere)
5. **Connect** → Drivers → Copy connection string
6. Replace `<password>` in the string with your actual password

---

### Step 2: Deploy Backend on Render

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Configure:
   ```
   Name:           traveliq-backend
   Root Directory: backend
   Runtime:        Node
   Build Command:  npm install
   Start Command:  node server.js
   ```
5. Add **Environment Variables**:
   ```
   PORT                = 5000
   NODE_ENV            = production
   MONGODB_URI         = mongodb+srv://... (your Atlas URI)
   JWT_SECRET          = <generate a strong 64-char random string>
   JWT_EXPIRE          = 7d
   ALLOWED_ORIGINS     = https://your-app.vercel.app
   WEATHER_API_KEY     = <optional - get free key at openweathermap.org>
   ```
6. Click **Create Web Service**
7. Wait for deploy → Copy your backend URL (e.g., `https://traveliq-backend.onrender.com`)

---

### Step 3: Deploy Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repo
3. Configure:
   ```
   Framework Preset:  Vite
   Root Directory:    frontend
   Build Command:     npm run build
   Output Directory:  dist
   ```
4. Add **Environment Variables**:
   ```
   VITE_API_URL = https://traveliq-backend.onrender.com/api
   VITE_APP_NAME = TravelIQ
   ```
5. Click **Deploy**
6. Your app is live at `https://your-app.vercel.app`

---

### Step 4: Connect Frontend ↔ Backend

1. Go back to **Render** → your backend service → **Environment**
2. Update `ALLOWED_ORIGINS` to your Vercel URL:
   ```
   ALLOWED_ORIGINS = https://your-app.vercel.app
   ```
3. Render will auto-redeploy

---

### Step 5: Seed Production Data (Optional)

```bash
cd backend
MONGODB_URI="your_atlas_uri" npm run seed
```

---

## 🌦️ Weather API Setup (Optional)

The app works perfectly with AI-generated mock weather data. To use real weather:

1. Sign up at [openweathermap.org](https://openweathermap.org/api) (free tier)
2. Copy your API key
3. Add to both `.env` (local) and Render env vars:
   ```
   WEATHER_API_KEY=your_api_key_here
   ```

---

## 🎯 Hackathon / Demo Guide

### Demo Flow (5 minutes)
1. **Login** with `alice@demo.com` / `demo123`
2. **Dashboard** — Show overview stats and AI insights panel
3. **Trips** — Click "European Summer" (active trip)
4. **Overview tab** — Show AI insights, budget prediction, smart recommendations
5. **Expenses tab** — Demo voice expense logging (click "Voice")
6. **Analytics tab** — Walk through charts
7. **Weather tab** — Show forecast
8. **Analytics page** — Comprehensive spending breakdown

### Unique Hackathon Feature: AI Trip Intelligence Engine
- **Real-time budget prediction** with confidence scoring
- **Auto-categorization** of expenses using NLP keyword matching
- **Risk scoring** (0-100) for each trip
- **Benchmark comparison** against global destination cost indices
- **Voice expense parsing** — say "Spent 45 on dinner" → instantly logged

---

## 🔐 API Endpoints Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get profile |
| GET | `/api/trips` | List trips |
| POST | `/api/trips` | Create trip |
| GET | `/api/trips/:id` | Trip detail |
| PUT | `/api/trips/:id` | Update trip |
| DELETE | `/api/trips/:id` | Delete trip |
| POST | `/api/trips/:id/insights` | Refresh AI insights |
| POST | `/api/trips/:id/collaborators` | Add collaborator |
| GET | `/api/expenses` | List expenses |
| POST | `/api/expenses` | Create expense |
| POST | `/api/expenses/voice` | Voice expense entry |
| DELETE | `/api/expenses/:id` | Delete expense |
| GET | `/api/analytics/dashboard` | Dashboard stats |
| GET | `/api/analytics/trip/:id` | Trip analytics |
| GET | `/api/analytics/insights` | AI insights |
| GET | `/api/notifications` | Get notifications |
| PUT | `/api/notifications/read-all` | Mark all read |
| GET | `/api/weather/trip/:id` | Trip weather |
| POST | `/api/uploads/trip/:id` | Upload document |

---

## 🛠️ Tech Stack

**Frontend:** React 18, Vite, React Router v6, Recharts, Axios, react-hot-toast, Lucide Icons, CSS Modules

**Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Helmet, express-rate-limit

**Deployment:** Vercel (frontend) + Render (backend) + MongoDB Atlas (database)

---

## 📧 Demo Credentials

```
Email:    alice@demo.com
Password: demo123

Email:    bob@demo.com
Password: demo123
```

---

*Built with ❤️ — TravelIQ*
