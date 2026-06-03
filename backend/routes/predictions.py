from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import Optional, List
import math
from datetime import datetime, timedelta
import random

from database import get_db
import models
import schemas
from model.predict import predict as ml_predict

router = APIRouter(prefix="/predictions", tags=["Predictions"])


# ─── POST /predictions/predict ───────────────────────────────────────────────

@router.post("/predict", response_model=schemas.PredictionResponse)
def predict_return_risk(
    request: schemas.PredictionRequest,
    db: Session = Depends(get_db)
):
    """Run ML prediction for an order's return risk."""
    features = {
        "product_category": request.product_category,
        "seller_rating": request.seller_rating,
        "customer_return_rate": request.customer_return_rate,
        "product_price": request.product_price,
        "avg_review_score": request.avg_review_score,
        "days_since_purchase": request.days_since_purchase or 1,
        "purchase_quantity": request.purchase_quantity,
        "order_value": request.order_value or (request.product_price * request.purchase_quantity),
    }

    result = ml_predict(features)

    # Optionally persist if order_id provided
    prediction_id = None
    if request.order_id:
        order = db.query(models.Order).filter(models.Order.id == request.order_id).first()
        if order:
            # Remove existing prediction if any
            existing = db.query(models.ReturnPrediction).filter(
                models.ReturnPrediction.order_id == request.order_id
            ).first()
            if existing:
                db.delete(existing)
                db.flush()

            db_pred = models.ReturnPrediction(
                order_id=request.order_id,
                risk_score=result["risk_score"],
                risk_level=result["risk_level"],
                predicted_reasons=result["predicted_reasons"],
                feature_importances=result["feature_importances"],
                shap_values=result["feature_importances"],  # use importances as proxy
            )
            db.add(db_pred)
            db.commit()
            db.refresh(db_pred)
            prediction_id = db_pred.id

    return schemas.PredictionResponse(
        risk_score=result["risk_score"],
        risk_level=result["risk_level"],
        predicted_reasons=result["predicted_reasons"],
        feature_importances=result["feature_importances"],
        order_id=request.order_id,
        prediction_id=prediction_id,
    )


# ─── GET /predictions/{order_id} ─────────────────────────────────────────────

@router.get("/{order_id}", response_model=schemas.ReturnPredictionResponse)
def get_prediction_by_order(order_id: int, db: Session = Depends(get_db)):
    """Retrieve stored prediction for a specific order."""
    pred = db.query(models.ReturnPrediction).filter(
        models.ReturnPrediction.order_id == order_id
    ).first()
    if not pred:
        raise HTTPException(status_code=404, detail="Prediction not found for this order.")
    return pred


# ─── GET /predictions ────────────────────────────────────────────────────────

@router.get("", response_model=schemas.PaginatedResponse)
def list_predictions(
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=100),
    risk_level: Optional[str] = Query(default=None),
    db: Session = Depends(get_db)
):
    """List all predictions with pagination and optional risk level filter."""
    query = db.query(models.ReturnPrediction)

    if risk_level:
        query = query.filter(models.ReturnPrediction.risk_level == risk_level)

    total = query.count()
    pages = math.ceil(total / size) if total > 0 else 1
    items = query.order_by(desc(models.ReturnPrediction.created_at)).offset((page - 1) * size).limit(size).all()

    return schemas.PaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages,
    )


# ─── GET /predictions/stats ───────────────────────────────────────────────────

@router.get("/stats/summary", response_model=schemas.StatsResponse)
def get_stats(db: Session = Depends(get_db)):
    """Get aggregate statistics for dashboard."""
    total_orders = db.query(models.Order).count()
    total_predictions = db.query(models.ReturnPrediction).count()

    high_risk = db.query(models.ReturnPrediction).filter(
        models.ReturnPrediction.risk_level == "High"
    ).count()
    medium_risk = db.query(models.ReturnPrediction).filter(
        models.ReturnPrediction.risk_level == "Medium"
    ).count()
    low_risk = db.query(models.ReturnPrediction).filter(
        models.ReturnPrediction.risk_level == "Low"
    ).count()

    avg_score_row = db.query(func.avg(models.ReturnPrediction.risk_score)).scalar()
    avg_risk_score = round(float(avg_score_row or 0), 2)

    returned_count = db.query(models.Order).filter(models.Order.is_returned == True).count()
    return_rate = round(returned_count / total_orders, 4) if total_orders > 0 else 0.0

    # Money at risk: sum of price_paid for high-risk orders with predictions
    high_risk_orders = (
        db.query(models.Order)
        .join(models.ReturnPrediction, models.ReturnPrediction.order_id == models.Order.id)
        .filter(models.ReturnPrediction.risk_level == "High")
        .all()
    )
    money_at_risk = round(sum(o.price_paid * o.quantity for o in high_risk_orders), 2)

    # Category risk breakdown
    categories_data = (
        db.query(
            models.Product.category,
            func.avg(models.ReturnPrediction.risk_score).label("avg_risk"),
            func.count(models.ReturnPrediction.id).label("count"),
        )
        .join(models.Order, models.Order.product_id == models.Product.id)
        .join(models.ReturnPrediction, models.ReturnPrediction.order_id == models.Order.id)
        .group_by(models.Product.category)
        .all()
    )
    category_risk = [
        {"category": row.category, "avg_risk": round(float(row.avg_risk), 2), "count": row.count}
        for row in categories_data
    ]

    # Recent predictions (last 10)
    recent_preds = (
        db.query(models.ReturnPrediction, models.Order, models.Product, models.Customer)
        .join(models.Order, models.Order.id == models.ReturnPrediction.order_id)
        .join(models.Product, models.Product.id == models.Order.product_id)
        .join(models.Customer, models.Customer.id == models.Order.customer_id)
        .order_by(desc(models.ReturnPrediction.created_at))
        .limit(10)
        .all()
    )
    recent_predictions = [
        {
            "prediction_id": pred.id,
            "order_id": order.id,
            "product_name": product.name,
            "customer_name": customer.name,
            "risk_score": pred.risk_score,
            "risk_level": pred.risk_level,
            "created_at": pred.created_at.isoformat() if pred.created_at else None,
        }
        for pred, order, product, customer in recent_preds
    ]

    # Risk trend (last 14 days - synthetic based on stored predictions)
    now = datetime.utcnow()
    risk_trend = []
    for i in range(13, -1, -1):
        day = now - timedelta(days=i)
        label = day.strftime("%b %d")
        preds_on_day = (
            db.query(func.avg(models.ReturnPrediction.risk_score))
            .filter(
                func.date(models.ReturnPrediction.created_at) == day.date()
            )
            .scalar()
        )
        risk_trend.append({
            "date": label,
            "avg_risk": round(float(preds_on_day or 0), 2),
        })

    return schemas.StatsResponse(
        total_orders=total_orders,
        total_predictions=total_predictions,
        high_risk_count=high_risk,
        medium_risk_count=medium_risk,
        low_risk_count=low_risk,
        avg_risk_score=avg_risk_score,
        return_rate=return_rate,
        money_at_risk=money_at_risk,
        category_risk=category_risk,
        recent_predictions=recent_predictions,
        risk_trend=risk_trend,
    )
