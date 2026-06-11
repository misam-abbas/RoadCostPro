# 🛣️ RoadCost Pro — Road Construction Cost Analysis System

A full-stack professional web application for road construction cost estimation, material price management, contractor comparison, and project analytics.

---

## 📁 Project Structure

```
road-cost-system/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js          # PostgreSQL connection pool
│   │   ├── controllers/
│   │   │   ├── auth.js              # Login, register, profile
│   │   │   ├── projects.js          # CRUD + dashboard stats
│   │   │   ├── materials.js         # Materials + price history
│   │   │   ├── calculator.js        # Cost estimation engine
│   │   │   ├── contractors.js       # Contractor + quotes
│   │   │   └── suppliers.js         # Supplier management
│   │   ├── middleware/
│   │   │   └── auth.js              # JWT authentication
│   │   ├── routes/
│   │   │   └── index.js             # All API routes
│   │   ├── utils/
│   │   │   ├── migrate.js           # Database schema migration
│   │   │   └── seed.js              # Sample data seeder
│   │   └── server.js                # Express app entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/common/
│   │   │   └── Layout.jsx           # Sidebar navigation
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx        # Authentication
│   │   │   ├── DashboardPage.jsx    # Main dashboard
│   │   │   ├── ProjectsPage.jsx     # Project management
│   │   │   ├── ProjectDetailPage.jsx # Project details + quotes
│   │   │   ├── MaterialsPage.jsx    # Material management
│   │   │   ├── CalculatorPage.jsx   # Cost calculator
│   │   │   ├── MarketPage.jsx       # Market analysis
│   │   │   ├── ContractorsPage.jsx  # Contractor management
│   │   │   ├── QualityPage.jsx      # Quality analysis
│   │   │   └── ReportsPage.jsx      # PDF report generation
│   │   ├── store/
│   │   │   └── authStore.js         # Zustand auth state
│   │   ├── styles/
│   │   │   └── globals.css          # Global CSS + design tokens
│   │   ├── utils/
│   │   │   └── api.js               # Axios client + helpers
│   │   ├── App.jsx                  # Router + query client
│   │   └── main.jsx                 # React entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
└── README.md
```

---

## 🗄️ Database Schema

### Core Tables
| Table | Purpose |
|-------|---------|
| `users` | Auth — engineers, contractors, admins |
| `projects` | Road projects with specs and costs |
| `suppliers` | Material suppliers |
| `material_types` | Categories: asphalt, cement, steel, etc. |
| `materials` | Price entries per material per supplier |
| `material_price_history` | 12-month price trend data |
| `contractors` | Registered construction firms |
| `contractor_quotes` | Bids submitted per project |
| `equipment` | Equipment catalog with daily rates |
| `project_equipment` | Equipment usage per project |
| `cost_predictions` | Calculator estimate history |
| `risk_assessments` | Project risk register |
| `reports` | Generated report metadata |

---

## 🚀 Installation

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### 1. Clone and install

```bash
# Install backend dependencies
cd road-cost-system/backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
NODE_ENV=development
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=road_cost_system
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_minimum_32_chars
FRONTEND_URL=http://localhost:3000
```

### 3. Create PostgreSQL database

```bash
psql -U postgres -c "CREATE DATABASE road_cost_system;"
```

### 4. Run migrations and seed

```bash
cd backend
node src/utils/migrate.js
node src/utils/seed.js
```

### 5. Start development servers

**Backend** (terminal 1):
```bash
cd backend
npm run dev
# API running at http://localhost:5000
```

**Frontend** (terminal 2):
```bash
cd frontend
npm run dev
# App running at http://localhost:3000
```

### 6. Login

Open `http://localhost:3000`

| Email | Password | Role |
|-------|----------|------|
| admin@roadcost.com | Admin@123 | Admin |
| ahmed@civileng.com | Admin@123 | Engineer |
| sara@constructpk.com | Admin@123 | Contractor |

---

## 🔌 API Reference

### Authentication
```
POST /api/auth/login         → Login, receive JWT
POST /api/auth/register      → Create account
GET  /api/auth/profile       → Get current user
```

### Dashboard
```
GET  /api/dashboard/stats    → Portfolio KPIs + recent projects
```

### Projects
```
GET    /api/projects         → List all projects (supports ?status=)
GET    /api/projects/:id     → Project details with risks & quotes
POST   /api/projects         → Create project
PUT    /api/projects/:id     → Update project
DELETE /api/projects/:id     → Delete project
```

### Materials
```
GET  /api/material-types             → All material type categories
GET  /api/materials                  → All materials (supports ?type_id=)
GET  /api/materials/:id              → Single material
POST /api/materials                  → Add material
PUT  /api/materials/:id              → Update material/price
DELETE /api/materials/:id            → Deactivate material
GET  /api/materials/compare/:type_id → Price comparison across suppliers
GET  /api/materials/history/:type_id → Price history (supports ?months=)
GET  /api/market/overview            → Latest prices + changes
```

### Calculator
```
POST /api/calculator/estimate     → Full cost estimate with breakdown
GET  /api/calculator/accuracy     → Historical prediction accuracy
```

### Contractors
```
GET  /api/contractors             → All contractors
GET  /api/contractors/ranking     → Performance-ranked list
GET  /api/contractors/:id         → Contractor + quote history
POST /api/contractors             → Register contractor
PUT  /api/contractors/:id         → Update contractor
GET  /api/projects/:id/quotes     → All quotes for a project
POST /api/projects/:id/quotes     → Add contractor quote
```

### Suppliers
```
GET  /api/suppliers               → All suppliers with stats
POST /api/suppliers               → Add supplier
PUT  /api/suppliers/:id           → Update supplier
```

---

## ⚙️ Cost Calculation Engine

The calculator (`backend/src/controllers/calculator.js`) uses engineering standards to estimate costs:

### Asphalt Roads
- Surface course: 50mm (light) / 70mm (medium) / 100mm (heavy)
- Base course: 150–250mm crushed aggregate
- Sub-base: 200–300mm gravel
- Labor: 38–48% of material cost
- Equipment: 18–24% of material cost
- Contingency: 8–12%

### Concrete Roads
- Slab thickness: 200–300mm
- Base: 150–250mm
- 8.5 cement bags/m³ concrete
- Labor: 45–55% of material cost

### Gravel Roads
- Surface: 150–250mm compacted gravel
- Labor: 30–38% of material cost

---

## 🏗️ Deployment

### Docker (recommended)

Create `docker-compose.yml` in the project root:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: road_cost_system
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: securepassword
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: road_cost_system
      DB_USER: postgres
      DB_PASSWORD: securepassword
      JWT_SECRET: your_production_jwt_secret_min_64_chars
      FRONTEND_URL: https://yourdomain.com
    depends_on:
      - postgres

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  pgdata:
```

Add `Dockerfile` to backend:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "src/server.js"]
```

Add `Dockerfile` to frontend:
```dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
```

```bash
docker-compose up -d
docker-compose exec backend node src/utils/migrate.js
docker-compose exec backend node src/utils/seed.js
```

### Manual VPS Deployment (Ubuntu)

```bash
# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib
sudo -u postgres createdb road_cost_system

# PM2 for process management
sudo npm install -g pm2

# Build frontend
cd frontend && npm run build
# Serve with nginx from /dist

# Start backend
cd backend
npm ci --production
pm2 start src/server.js --name roadcost-api
pm2 save && pm2 startup
```

---

## 🔒 Security Features

- **JWT Authentication** — Stateless token-based auth, 7-day expiry
- **bcrypt** — Password hashing with salt rounds=10
- **Helmet.js** — Secure HTTP headers
- **CORS** — Restricted to configured frontend URL
- **Rate Limiting** — 500 requests/15min per IP
- **Role-based access** — admin / engineer / contractor / viewer
- **Input validation** — Parameterized SQL queries (no injection risk)

---

## 📊 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS + CSS custom properties |
| State | Zustand + React Query |
| Charts | Recharts |
| PDF | jsPDF + jsPDF-AutoTable |
| HTTP | Axios |
| Backend | Node.js + Express |
| Database | PostgreSQL 15 |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Security | Helmet + CORS + express-rate-limit |

---

## 🎨 Design System

- **Font**: Barlow Condensed (headings) + DM Sans (body) + JetBrains Mono (numbers)
- **Theme**: Dark engineering dashboard (#080d1a background)
- **Accent**: Electric blue (#1a56ff) with cyan, emerald, amber accents
- **Animations**: CSS fade-in on page load, hover transitions
- **Charts**: Dark-themed Recharts with custom tooltips

---

## 📝 Sample Data

The seed script populates:
- **3 users** (admin, engineer, contractor)
- **10 material types** (asphalt, cement, steel, etc.)
- **8 suppliers** (NLC, FWO, Attock Cement, PARCO, etc.)
- **14 material price entries**
- **12 months of price history** for 4 key materials
- **7 contractors** (NESPAK, FWO, Descon, CSCEC, etc.)
- **5 major projects** (Lahore Ring Road, N-55, etc.)
- **Contractor quotes** for first project
- **Risk assessments** with contingency costs
- **10 equipment types** with daily rates

---

## 📄 License

MIT License — Free for commercial and educational use.

---

*Built for civil engineers, contractors, and project managers working on road infrastructure in Pakistan and the wider South Asian market.*
