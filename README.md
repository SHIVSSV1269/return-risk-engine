# Return Risk Prediction Engine 🛡️

<div align="center">

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.4-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**An AI-powered e-commerce return risk prediction platform using Random Forest ML with explainable feature importance.**

</div>

---

## ✨ Features

- 🤖 **ML Risk Scoring** — Random Forest classifier trained on 1,500 synthetic e-commerce orders with GridSearchCV optimization
- 📊 **Interactive Dashboard** — Real-time stats cards, category risk bar charts, and 14-day trend analysis
- 🎯 **Return Risk Predictor** — Instant predictions with animated SVG risk gauge, confidence score, and predicted return reasons
- 🔍 **Feature Importance** — See exactly which factors (price, seller rating, category, etc.) drive each prediction
- 📈 **Analytics Deep Dive** — Reason distribution pie chart, risk histogram, and high-risk order leaderboard
- 🗄️ **Full CRUD API** — Customers, Products, and Orders management with pagination
- 🌐 **Auto-seeded Data** — 80 realistic orders seeded on first startup
- 🐳 **Docker Ready** — One-command deployment with Docker Compose

---

## 🧠 ML Concepts Used

| Concept | Implementation |
|---------|---------------|
| **Random Forest** | Primary return risk classifier (binary) + reason classifier (multiclass) |
| **GridSearchCV** | Hyperparameter tuning with 5-fold cross-validation |
| **Label Encoding** | Categorical product category encoding |
| **Class Balancing** | `class_weight='balanced'` to handle return/no-return imbalance |
| **Feature Engineering** | `order_value = price × quantity`, log-transformed features |
| **Probability Calibration** | Risk score = `predict_proba()[:, 1] × 100` |
| **Feature Importance** | Random Forest `.feature_importances_` for explainability |

### Features Used for Prediction
- `product_category` (encoded)
- `seller_rating` (1.0–5.0)
- `customer_return_rate` (0.0–1.0 historical)
- `product_price` ($)
- `avg_review_score` (1.0–5.0)
- `days_since_purchase`
- `purchase_quantity`
- `order_value` (price × quantity)

---

## 🛠️ Tech Stack

**Backend**
- FastAPI + Uvicorn
- SQLAlchemy 2.0 + PostgreSQL
- scikit-learn (RandomForest, GridSearchCV)
- Pydantic v2, python-dotenv

**Frontend**
- React 18 + Vite
- React Router v6
- Recharts (bar, area, pie charts)
- Lucide React icons
- Custom dark glassmorphism CSS

**Infrastructure**
- Docker + Docker Compose
- PostgreSQL 15
- Nginx (frontend container)

---

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# Clone and navigate
cd return-risk-engine

# Build and run everything
docker compose up --build

# Visit:
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# Swagger Docs: http://localhost:8000/docs
```

### Option 2: Local Development

**Prerequisites:** Python 3.11+, Node.js 20+, PostgreSQL 15

#### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Train the ML models (one-time)
python model/train.py

# Configure database (edit .env if needed)
# DATABASE_URL=postgresql://postgres:password@localhost:5432/returnrisk

# Start the API server
uvicorn main:app --reload --port 8000
```

#### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev

# Visit http://localhost:3000
```

---

## 📡 API Endpoints

### Predictions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/predictions/predict` | Run ML return risk prediction |
| `GET` | `/predictions` | List all predictions (paginated) |
| `GET` | `/predictions/{order_id}` | Get prediction for specific order |
| `GET` | `/predictions/stats/summary` | Aggregate dashboard statistics |

### Sample Prediction Request

```bash
curl -X POST http://localhost:8000/predictions/predict \
  -H "Content-Type: application/json" \
  -d '{
    "product_category": "Clothing",
    "customer_return_rate": 0.35,
    "product_price": 89.99,
    "seller_rating": 3.2,
    "avg_review_score": 2.8,
    "purchase_quantity": 2,
    "days_since_purchase": 3
  }'
```

### Sample Response

```json
{
  "risk_score": 72.4,
  "risk_level": "High",
  "predicted_reasons": [
    "Does not fit / Size issue",
    "Not as described",
    "Changed mind"
  ],
  "feature_importances": {
    "Customer Return Rate": 0.2841,
    "Product Category": 0.1923,
    "Avg Review Score": 0.1456,
    "Seller Rating": 0.1234,
    "Product Price": 0.0987,
    "Order Value": 0.0823,
    "Purchase Quantity": 0.0421,
    "Days Since Purchase": 0.0315
  }
}
```

### Orders & Catalog

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/customers` | List customers (paginated) |
| `POST` | `/customers` | Create customer |
| `GET/PUT/DELETE` | `/customers/{id}` | CRUD operations |
| `GET` | `/products` | List products (paginated) |
| `POST` | `/products` | Create product |
| `GET/PUT/DELETE` | `/products/{id}` | CRUD operations |
| `GET` | `/orders` | List orders (paginated) |
| `POST` | `/orders` | Create order |
| `GET/PUT/DELETE` | `/orders/{id}` | CRUD operations |
| `GET` | `/health` | Health check |

---

## 📁 Project Structure

```
return-risk-engine/
├── backend/
│   ├── model/
│   │   ├── train.py          # ML training script
│   │   ├── predict.py        # Inference module
│   │   ├── return_model.pkl  # Trained risk classifier
│   │   ├── reason_model.pkl  # Trained reason classifier
│   │   └── category_encoder.pkl
│   ├── routes/
│   │   ├── predictions.py    # Prediction endpoints
│   │   └── orders.py         # CRUD endpoints
│   ├── main.py               # FastAPI app + seeding
│   ├── database.py           # SQLAlchemy setup
│   ├── models.py             # DB models
│   ├── schemas.py            # Pydantic schemas
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Predict.jsx
│   │   │   └── Analytics.jsx
│   │   ├── components/
│   │   │   ├── RiskGauge.jsx
│   │   │   └── FeatureImportance.jsx
│   │   ├── api/
│   │   │   └── client.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 📸 Screenshots

| Dashboard | Predict | Analytics |
|-----------|---------|-----------|
| Real-time stats and trend charts | Animated risk gauge with AI explanation | Category breakdown and reason distribution |

---

## 🔧 Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://postgres:password@localhost:5432/returnrisk` | PostgreSQL connection string |
| `SECRET_KEY` | `your-super-secret-key` | JWT signing key |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Token expiry |

---

## 📄 License

MIT © 2024 Return Risk Prediction Engine
