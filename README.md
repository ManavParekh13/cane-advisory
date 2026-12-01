# 🌱 SmartSugar – AI Irrigation Advisory System

**Live demo: https://smartsugar.vercel.app** (demo logins in [section 7](#-7-demo-credentials-for-grading--testing))

> **A Full-Stack Agricultural Decision-Support System for Sugarcane Precision Irrigation**  
> *Developed as a College-Level Mini Project (AgriTech & AI Specialization)*

---

## ✅ Status

What is real, what is simulated, and what is not built yet. Legend: ✅ real · 🟡 partial · 🧪 simulated · ❌ not built

| Feature | Status | Notes |
|---|---|---|
| Register / login / JWT / roles | ✅ real | bcrypt-hashed passwords, JWT auth. Sign-up creates farmers only. API-tested (bad password, duplicate email, 401s, expired and forged tokens) |
| Farm & plot CRUD | ✅ real | Stored in MongoDB. Farmers are limited to their own data. API-tested, including cross-user access attempts |
| Input validation | ✅ real | zod on auth, farm, plot and recommendation-generation bodies. Other endpoints are not validated yet |
| Irrigation engine | ✅ real | Deterministic agronomic rules (moisture, crop stage, soil, weather), **not** a trained ML model. Unit-tested |
| Recommendations (generate / accept / reject) | ✅ real | Runs the engine on the plot's latest stored readings. API-tested |
| Sensor readings | 🧪 simulated | No physical IoT devices. A simulator writes readings every 60 s when the backend runs as a normal Node server. On Vercel there is no background process, so readings only change when triggered from the UI |
| Weather forecast | 🧪 simulated | Seeded demo data, or a fixed pattern generated in `weatherController.js`. No weather API is called |
| Multilingual assistant (EN/HI/MR/KN) | 🟡 partial | Keyword rules with canned answers, no LLM. Unit-tested |
| Frontend | 🟡 partial | 11 pages, code-split per route. Component tests cover login, route guards and the advisory page only |
| Health endpoint | ✅ real | `GET /api/health` checks the database and reports the version and deployed commit |
| CI | ✅ real | GitHub Actions: backend tests, frontend tests, frontend build |
| Deployment | ✅ real | Live on Vercel (Hobby) with MongoDB Atlas M0 in Mumbai; API functions run in Mumbai (`bom1`). Smoke-tested: register, login, farm, plot, recommendation. See `DEPLOYMENT.md` |

---

## 📌 1. Project Overview

**SmartSugar** is an agricultural decision-support web application engineered to optimize water usage, prevent drought stress, and maximize sucrose yields for sugarcane cultivators. 

The system continuously integrates:
- **Simulated IoT Telemetry**: Root-zone soil moisture (%), soil temperature (°C), ambient temperature, and relative humidity.
- **Regional Agro-Meteorology**: 7-day precipitation forecasts, rainfall probability, and reference evapotranspiration ($ET_0$).
- **Sugarcane Crop Stages**: Germination (0–35d), Tillering (35–100d), Grand Growth (100–270d), and Maturation (270–360d) with physiological crop coefficient ($K_c$) modeling.
- **Historical Irrigation Logs**: Applied water volume and schedule adherence.

Using this multi-variable input stream, the **SmartSugar AI Irrigation Recommendation Engine** computes plot-specific irrigation timings, pump run durations (hours), and water requirement volumes (Liters), while providing transparent agronomic rationales.

---

## 🎯 2. Problem Statement & Solution

### The Challenge in Conventional Sugarcane Farming
Sugarcane is one of the most water-intensive crops, demanding between 1,500 mm to 2,500 mm of water per crop cycle. Traditional flood or unmonitored drip irrigation leads to:
1. **Severe Water Wastage**: Up to 40% of water is lost to deep percolation and evaporation.
2. **Soil Salinization & Root Rotting**: Over-watering deprives roots of oxygen ($O_2$) and causes nutrient leaching.
3. **Yield Stunting**: Drought stress during the Grand Growth stage permanently stunts stalk elongation and sugar accumulation.
4. **Rainfall Inefficiency**: Pumping water hours before sudden heavy rainfall leads to waterlogging and wasted electricity.

### The SmartSugar Solution
SmartSugar introduces a closed-loop agronomic workflow:
$$\text{Sensors} \rightarrow \text{Weather Forecast} \rightarrow \text{AI Engine} \rightarrow \text{Actionable Recommendation} \rightarrow \text{Farmer Execution}$$
- Delays irrigation automatically when heavy precipitation ($\ge 65\%$) is forecast.
- Customizes water volume based on plot acreage, soil holding capacity, and crop stage.
- Empowers farmers with a multilingual conversational AI assistant in **English, Hindi, Marathi, and Kannada**.

---

## 🛠️ 3. Technology Stack

### Frontend
- **Framework**: React.js (v18) with Vite
- **Routing**: React Router DOM (v6) with Protected & Role-Based Routes
- **Styling**: Tailwind CSS with custom AgriTech color tokens (`#166534`, `#22C55E`, `#84CC16`, `#F7FAF5`, `#172117`) and Poppins typography
- **Visualizations**: Recharts (AreaChart, BarChart, LineChart, PieChart)
- **Geospatial Mapping**: Leaflet & React-Leaflet with custom plot polygon boundaries and telemetry popups
- **Icons**: Lucide React
- **HTTP Client**: Axios with Bearer JWT interceptors

### Backend
- **Runtime**: Node.js (v20 LTS) & Express.js
- **Database**: MongoDB with Mongoose ODM
- **Database Engine**: Dual-mode connection (Local/Atlas MongoDB via `MONGO_URI` with automatic zero-config fallback to `mongodb-memory-server`)
- **Authentication**: JWT (JSON Web Tokens) with `bcryptjs` password hashing
- **Architecture**: Modular Controller-Service-Repository pattern with centralized error middleware
- **IoT Simulator**: Background telemetry pulse generator producing realistic moisture fluctuations

---

## 🏗️ 4. Application Architecture

```text
                                  React 18 Frontend (Vite)
                     ┌───────────────────────┴────────────────────────┐
                     ↓                                                ↓
             Farmer Dashboard                               Admin Command Center
         (KPIs, Charts, Maps, Recs)                     (Surveillance, Users, Broadcast)
                     └───────────────────────┬────────────────────────┘
                                             ↓ Axios (JWT Auth)
                                 REST API (Express.js)
                     ┌───────────────────────┼────────────────────────┐
                     ↓                       ↓                        ↓
              Auth Middleware         Role Middleware          Error Middleware
                     ↓                       ↓                        ↓
            Controllers & Routes    IoT Telemetry Stream     AI Recommendation Engine
                     ↓                       ↓                        ↓
          Mongoose Models (User, Farm, Plot, Sensor, Weather, Irrigation, Alert, Chat)
                                             ↓
                                  MongoDB / Embedded Mongo
```

---

## 📂 5. Database Schema & Collections

| Model | Key Fields | Description |
|---|---|---|
| **User** | `name`, `email`, `phone`, `password`, `role`, `preferredLanguage`, `location` | Farmer & Admin accounts |
| **Farm** | `farmerId`, `farmName`, `location`, `totalArea`, `soilType` | Agricultural land holdings |
| **Plot** | `farmId`, `plotName`, `area`, `cropVariety`, `cropStage`, `latitude`, `longitude`, `boundary`, `soilType`, `status` | Individual monitored sugarcane parcels |
| **Sensor** | `plotId`, `sensorType`, `value`, `unit`, `timestamp`, `batteryLevel`, `status` | IoT telemetry (Moisture, Air Temp, Humidity, Soil Temp) |
| **Weather** | `location`, `date`, `temperature`, `humidity`, `rainProbability`, `rainfall`, `evapotranspiration` | 7-day agro-meteorological records |
| **AIRecommendation** | `plotId`, `recommendedDate`, `duration`, `waterRequirement`, `soilMoisture`, `waterStressProbability`, `yieldLossRisk`, `actionTitle`, `reason`, `factors`, `status` | AI-generated irrigation advisories |
| **Irrigation** | `plotId`, `scheduledDate`, `startTime`, `duration`, `waterQuantity`, `status`, `source`, `notes` | Planned and executed irrigation cycles |
| **Alert** | `userId`, `plotId`, `type`, `title`, `message`, `severity`, `isRead` | In-app notification center |
| **ChatMessage** | `userId`, `plotId`, `message`, `response`, `language`, `timestamp` | Multilingual assistant conversation history |

---

## 🚀 6. Installation & Quick Start

### Prerequisites
- Node.js 22 (the version CI and Vercel use; the frontend test tooling needs 22.22+ or 24.15+)
- npm (v9+)

### Step 1: Clone Repository
```bash
git clone https://github.com/ManavParekh13/smartsugar.git
cd smartsugar
```

### Step 2: Backend Setup
```bash
cd backend
npm install
npm run seed     # Populates rich demo data (2 admins, 5 farmers, 8 farms, 15 plots, 7-day sensors)
npm run dev      # Starts Express backend on http://localhost:5000
```
> **Note**: The backend automatically initializes an embedded MongoDB engine if local MongoDB is not running, ensuring zero setup friction.

### Step 3: Frontend Setup
In a new terminal window:
```bash
cd frontend
npm install
npm run dev      # Starts Vite dev server on http://localhost:5173
```

Open your browser at: **`http://localhost:5173`**

### Running the tests
```bash
cd backend
npm test      # engine + assistant unit tests, and API tests (supertest + in-memory MongoDB)

cd ../frontend
npm test      # component tests (Vitest + Testing Library): login, route guards, advisory
```
The first backend run downloads a MongoDB binary for `mongodb-memory-server` (about 70 MB). CI runs both suites
and the frontend build on every push and pull request.

---

## 🔑 7. Demo Credentials (For Grading & Testing)

| Role | Email | Password | Pre-seeded Data |
|---|---|---|---|
| **Farmer (Lead)** | `farmer@example.com` | `Farmer@123` | 2 Farms (Panchaganga, Radhanagari), 5 Plots, Live Sensors, Active Recommendations |
| **Admin / Agronomist** | `admin@example.com` | `Admin@123` | System-wide statistics, all 8 farms, 15 plots, regional broadcast alerts |

> **Tip**: You can also use the **1-Click Demo Buttons** on the Login page for instant access!

---

## 🌐 8. REST API Documentation

Request bodies for auth, farms, plots and recommendation generation are validated with zod. Invalid input returns
`400` with `{ success: false, message, errors: [{ field, message }] }`, and unknown fields are dropped. Farmers can only
access their own farms, plots and recommendations (`403` otherwise); admins and agronomists can access all.

### Health
- `GET /api/health` — Public. Runs one cheap database read and returns `200 { status: "ok", db: "ok", version, commit }`,
  or `503 { status: "error", db: "down", ... }` if the database can't be queried. `commit` is the deployed Git commit on Vercel.

### Authentication
- `POST /api/auth/register` — Register a new farmer (public sign-up cannot create admin or agronomist accounts)
- `POST /api/auth/login` — Sign in and retrieve JWT token
- `GET  /api/auth/me` — Get current user profile *(Protected)*
- `POST /api/auth/logout` — Invalidate user session

### Farms & Plots (CRUD)
- `GET    /api/farms` — List farms (filtered by farmer)
- `POST   /api/farms` — Create a new farm
- `PUT    /api/farms/:id` — Update farm details
- `DELETE /api/farms/:id` — Delete farm and its plots
- `GET    /api/plots` — List plots with attached latest sensor telemetry
- `POST   /api/plots` — Add plot and initialize baseline sensors
- `PUT    /api/plots/:id` — Update plot stage / coordinates
- `DELETE /api/plots/:id` — Remove plot

### IoT Sensors
- `GET  /api/sensors/:plotId/latest` — Get latest readings for all 4 sensor types
- `GET  /api/sensors/:plotId/history?range=7d` — 7-day historical telemetry for charting
- `POST /api/sensors/simulate/trigger` — Manually trigger an instant telemetry variation pulse

### AI Recommendation Engine
- `GET  /api/recommendations` — Fetch all generated advisories
- `GET  /api/recommendations/:plotId` — Advisories for a specific plot
- `POST /api/recommendations/generate` — Execute AI recommendation calculation and persist in DB
- `PUT  /api/recommendations/:id/accept` — Accept advisory and automatically create an Irrigation schedule
- `PUT  /api/recommendations/:id/reject` — Reject advisory

### Irrigation Management
- `GET    /api/irrigation` — List historical & scheduled runs
- `POST   /api/irrigation` — Create manual irrigation schedule
- `PUT    /api/irrigation/:id` — Update status (e.g. mark Completed)
- `DELETE /api/irrigation/:id` — Remove schedule

### Agro-Meteorology
- `GET /api/weather` — Current weather and 7-day precipitation forecast
- `GET /api/weather/:location` — Location-specific forecast

### AI Farmer Assistant
- `POST   /api/assistant/chat` — Submit query in English, Hindi, Marathi, or Kannada
- `GET    /api/assistant/history` — Get conversation log
- `DELETE /api/assistant/clear` — Clear chat history

### Admin & System Analytics
- `GET  /api/stats/farmer` — Farmer KPI summary
- `GET  /api/stats/admin` — System overview metrics *(Admin only)*
- `POST /api/alerts/broadcast` — Broadcast alert to all farmers *(Admin only)*

---

## 📱 9. Frontend Pages Showcase

1. **Home / Landing Page (`/`)**: Hero branding, value proposition, four-step operational workflow, agronomic problem/solution breakdown, and language highlights.
2. **Authentication (`/login`, `/register`)**: Tabbed login with 1-click demo accounts, form validation, and language preference selection.
3. **Farmer Dashboard (`/dashboard`)**: Real-time KPI cards, live simulated IoT sensor ticker, Spotlight AI Recommendation card with 1-click Accept/Reject, Recharts telemetry area chart, and plot distribution.
4. **Farm & Plot Management (`/farms`)**: Full CRUD interface for farms and plots with modal dialogs, area summaries, and variety management.
5. **Interactive Farm Map (`/map`)**: React Leaflet geospatial view rendering plot boundaries, color-coded status markers, interactive popups, and side-panel inspection.
6. **AI Irrigation Advisory (`/advisory`)**: Advisory workbench allowing real-time recommendation generation (`POST /api/recommendations/generate`), reasoning transparency, and acceptance scheduling.
7. **Weather & Crop Health (`/weather`)**: 7-day precipitation forecast, rainfall vs temperature charts, ET0 indices, and sugarcane disease risk analysis (Red Rot, Smut, Shoot Borer, Wilt).
8. **AI Farmer Assistant (`/assistant`)**: Multilingual chatbot with prompt chips in English, Hindi, Marathi, and Kannada.
9. **Irrigation History (`/irrigation`)**: Historical water usage audit table, schedule tracking, and manual irrigation planner.
10. **Admin Command Center (`/admin`)**: Aggregated agronomic metrics, crop stage distribution, regional breakdown charts, user management, and broadcast alert dispatcher.

---

## 🔮 10. Future Scope

1. **Physical IoT Hardware Integration**: Connect ESP32 / Arduino LoRaWAN sensor nodes via MQTT.
2. **Deep Learning Integration**: Train LSTM recurrent networks on historical flux-tower evapotranspiration datasets for predictive 14-day soil moisture forecasting.
3. **Automated Solenoid Valve Control**: Integrate relay modules for zero-human-intervention drip valve scheduling.
4. **Drone Multispectral Imagery**: Ingest NDVI vegetation index maps to detect spatial water stress within large sugarcane plantations.

---

## 📜 11. Project Notice
*This is a college-level mini project intended for academic demonstration and decision-support simulation. Recommendations are derived from transparent agronomic equations and simulated IoT telemetry.*
