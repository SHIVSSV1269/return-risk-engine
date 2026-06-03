import os
import sys
import random
from datetime import datetime, timedelta
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

# ── Make sure model directory is importable ───────────────────────────────────
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import engine, SessionLocal
import models
from routes.orders import customers_router, products_router, orders_router
from routes.predictions import router as predictions_router

# ── Seed data constants ───────────────────────────────────────────────────────
SEED_CUSTOMERS = [
    ("Alice Johnson", "alice@example.com"),
    ("Bob Smith", "bob@example.com"),
    ("Carol White", "carol@example.com"),
    ("David Brown", "david@example.com"),
    ("Eva Martinez", "eva@example.com"),
    ("Frank Lee", "frank@example.com"),
    ("Grace Kim", "grace@example.com"),
    ("Henry Davis", "henry@example.com"),
    ("Isla Thompson", "isla@example.com"),
    ("Jack Wilson", "jack@example.com"),
]

SEED_PRODUCTS = [
    ("Samsung 4K TV 55\"", "Electronics", 799.99, 4.2, 0.18),
    ("Nike Air Max 270", "Footwear", 129.99, 4.5, 0.22),
    ("Levi's 501 Jeans", "Clothing", 69.99, 4.1, 0.28),
    ("Instant Pot Duo 7-in-1", "Home & Kitchen", 99.99, 4.7, 0.08),
    ("Python Crash Course", "Books", 29.99, 4.8, 0.04),
    ("LEGO Star Wars Set", "Toys & Games", 79.99, 4.6, 0.10),
    ("Neutrogena Face Wash", "Beauty & Personal Care", 14.99, 4.3, 0.07),
    ("Resistance Bands Set", "Sports & Outdoors", 24.99, 4.4, 0.12),
    ("Bosch Car Battery", "Automotive", 149.99, 4.1, 0.06),
    ("Sterling Silver Ring", "Jewelry", 49.99, 3.9, 0.19),
    ("Apple iPhone Case", "Electronics", 24.99, 4.0, 0.15),
    ("Adidas Running Shorts", "Clothing", 39.99, 4.2, 0.24),
    ("KitchenAid Stand Mixer", "Home & Kitchen", 329.99, 4.8, 0.05),
    ("Yoga Mat Premium", "Sports & Outdoors", 59.99, 4.5, 0.09),
    ("Gold Hoop Earrings", "Jewelry", 89.99, 3.8, 0.21),
]

RETURN_REASONS = [
    "Defective / Damaged",
    "Wrong item received",
    "Does not fit / Size issue",
    "Not as described",
    "Changed mind",
]


def seed_database(db):
    """Populate DB with sample data if tables are empty."""
    if db.query(models.Customer).count() > 0:
        return  # Already seeded

    print("Seeding database with sample data …")
    rng = random.Random(42)

    # Create customers
    customers = []
    for i, (name, email) in enumerate(SEED_CUSTOMERS):
        total_orders = rng.randint(5, 80)
        return_count = rng.randint(0, max(1, int(total_orders * 0.35)))
        c = models.Customer(
            name=name,
            email=email,
            total_orders=total_orders,
            return_count=return_count,
        )
        db.add(c)
        customers.append(c)
    db.flush()

    # Create products
    products = []
    for name, category, price, rating, ret_rate in SEED_PRODUCTS:
        p = models.Product(
            name=name,
            category=category,
            price=price,
            avg_rating=rating,
            total_reviews=rng.randint(50, 5000),
            return_rate=ret_rate,
        )
        db.add(p)
        products.append(p)
    db.flush()

    # Create orders + predictions
    from model.predict import predict as ml_predict

    now = datetime.utcnow()
    for i in range(80):
        customer = rng.choice(customers)
        product = rng.choice(products)
        quantity = rng.randint(1, 4)
        is_returned = rng.random() < product.return_rate
        days_ago = rng.randint(1, 180)
        purchase_date = now - timedelta(days=days_ago)

        order = models.Order(
            customer_id=customer.id,
            product_id=product.id,
            quantity=quantity,
            price_paid=round(product.price * rng.uniform(0.85, 1.05), 2),
            purchase_date=purchase_date,
            status="delivered" if not is_returned else "returned",
            is_returned=is_returned,
            return_reason=rng.choice(RETURN_REASONS) if is_returned else None,
        )
        db.add(order)
        db.flush()

        # Run ML prediction for each seeded order
        try:
            features = {
                "product_category": product.category,
                "seller_rating": round(rng.uniform(2.5, 5.0), 1),
                "customer_return_rate": customer.return_count / max(customer.total_orders, 1),
                "product_price": product.price,
                "avg_review_score": product.avg_rating,
                "days_since_purchase": days_ago,
                "purchase_quantity": quantity,
                "order_value": product.price * quantity,
            }
            result = ml_predict(features)
            # Offset created_at to spread over 14 days
            pred_date = now - timedelta(days=rng.randint(0, 13))
            pred = models.ReturnPrediction(
                order_id=order.id,
                risk_score=result["risk_score"],
                risk_level=result["risk_level"],
                predicted_reasons=result["predicted_reasons"],
                feature_importances=result["feature_importances"],
                shap_values=result["feature_importances"],
                created_at=pred_date,
            )
            db.add(pred)
        except Exception as e:
            print(f"Warning: could not create prediction for order {order.id}: {e}")

    db.commit()
    print(f"✅ Database seeded: {len(customers)} customers, {len(products)} products, 80 orders.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    except Exception as e:
        print(f"Seed error (non-fatal): {e}")
    finally:
        db.close()
    yield
    # Shutdown (nothing needed)


app = FastAPI(
    title="Return Risk Prediction Engine",
    description="ML-powered e-commerce return risk analysis API",
    version="1.0.0",
    lifespan=lifespan,
    openapi_tags=[
        {"name": "Health", "description": "Service health check"},
        {"name": "Predictions", "description": "ML return risk predictions"},
        {"name": "Orders & Catalog", "description": "Orders, customers, products CRUD"},
    ],
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(predictions_router)
app.include_router(customers_router)
app.include_router(products_router)
app.include_router(orders_router)


# ── Health check ──────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "Return Risk Prediction Engine",
        "version": "1.0.0",
    }


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "Return Risk Prediction Engine API",
        "docs": "/docs",
        "health": "/health",
    }
