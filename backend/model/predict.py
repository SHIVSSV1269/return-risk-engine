"""
predict.py - Load trained models and provide prediction utilities.
"""

import os
import numpy as np
import joblib
from typing import Dict, List, Any, Tuple

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

RETURN_MODEL_PATH = os.path.join(SCRIPT_DIR, "return_model.pkl")
REASON_MODEL_PATH = os.path.join(SCRIPT_DIR, "reason_model.pkl")
ENCODER_PATH = os.path.join(SCRIPT_DIR, "category_encoder.pkl")
FEATURE_NAMES_PATH = os.path.join(SCRIPT_DIR, "feature_names.pkl")

RETURN_REASONS = [
    "Defective / Damaged",
    "Wrong item received",
    "Does not fit / Size issue",
    "Not as described",
    "Changed mind",
    "Better price elsewhere",
    "Arrived too late",
]

CATEGORIES = [
    "Electronics", "Clothing", "Footwear", "Home & Kitchen",
    "Books", "Toys & Games", "Beauty & Personal Care",
    "Sports & Outdoors", "Automotive", "Jewelry"
]

FEATURE_DISPLAY_NAMES = {
    "category_encoded": "Product Category",
    "seller_rating": "Seller Rating",
    "customer_return_rate": "Customer Return Rate",
    "product_price": "Product Price",
    "avg_review_score": "Avg Review Score",
    "days_since_purchase": "Days Since Purchase",
    "purchase_quantity": "Purchase Quantity",
    "order_value": "Order Value",
}

# ── Lazy-loaded globals ────────────────────────────────────────────────────────
_return_model = None
_reason_model = None
_encoder = None
_feature_names = None


def _load_models():
    global _return_model, _reason_model, _encoder, _feature_names

    if not os.path.exists(RETURN_MODEL_PATH):
        # Auto-train if models don't exist
        print("Models not found — training now …")
        from model.train import train_models
        train_models()

    _return_model = joblib.load(RETURN_MODEL_PATH)
    _reason_model = joblib.load(REASON_MODEL_PATH)
    _encoder = joblib.load(ENCODER_PATH)
    _feature_names = joblib.load(FEATURE_NAMES_PATH)
    print("✅ Models loaded successfully.")


def get_models():
    global _return_model, _reason_model, _encoder, _feature_names
    if _return_model is None:
        _load_models()
    return _return_model, _reason_model, _encoder, _feature_names


def _encode_category(category: str, encoder) -> float:
    """Encode product category using the fitted LabelEncoder. Unknown → 0."""
    try:
        return float(encoder.transform([category])[0])
    except Exception:
        return 0.0


def _build_feature_vector(features: Dict[str, Any], encoder) -> np.ndarray:
    category = features.get("product_category", "Electronics")
    category_encoded = _encode_category(category, encoder)

    seller_rating = float(features.get("seller_rating", 3.5))
    customer_return_rate = float(features.get("customer_return_rate", 0.1))
    product_price = float(features.get("product_price", 50.0))
    avg_review_score = float(features.get("avg_review_score", 3.5))
    days_since_purchase = float(features.get("days_since_purchase", 1))
    purchase_quantity = float(features.get("purchase_quantity", 1))
    order_value = float(features.get("order_value", product_price * purchase_quantity))

    return np.array([[
        category_encoded,
        seller_rating,
        customer_return_rate,
        product_price,
        avg_review_score,
        days_since_purchase,
        purchase_quantity,
        order_value,
    ]])


def _risk_level(score: float) -> str:
    if score >= 65:
        return "High"
    elif score >= 35:
        return "Medium"
    return "Low"


def predict(features: Dict[str, Any]) -> Dict[str, Any]:
    """
    Predict return risk for a single order.

    Parameters
    ----------
    features : dict with keys:
        - product_category (str)
        - seller_rating (float 1-5)
        - customer_return_rate (float 0-1)
        - product_price (float)
        - avg_review_score (float 1-5)
        - days_since_purchase (int)
        - purchase_quantity (int)
        - order_value (float, optional)

    Returns
    -------
    dict with:
        - risk_score (float 0-100)
        - risk_level (str Low/Medium/High)
        - predicted_reasons (list[str])
        - feature_importances (dict)
    """
    return_model, reason_model, encoder, feature_names = get_models()

    X = _build_feature_vector(features, encoder)

    # ── Return probability ────────────────────────────────────────────────────
    proba = return_model.predict_proba(X)[0]
    return_prob = float(proba[1])
    risk_score = round(return_prob * 100, 2)
    risk_level = _risk_level(risk_score)

    # ── Reason prediction ─────────────────────────────────────────────────────
    reason_proba = reason_model.predict_proba(X)[0]
    top_3_idx = np.argsort(reason_proba)[::-1][:3]
    predicted_reasons = []
    for idx in top_3_idx:
        if idx < len(RETURN_REASONS) and reason_proba[idx] > 0.05:
            predicted_reasons.append(RETURN_REASONS[idx])

    if not predicted_reasons:
        predicted_reasons = [RETURN_REASONS[0]]

    # ── Feature importances ───────────────────────────────────────────────────
    importances = return_model.feature_importances_
    feature_importances = {}
    for fname, imp in zip(feature_names, importances):
        display = FEATURE_DISPLAY_NAMES.get(fname, fname)
        feature_importances[display] = round(float(imp), 4)

    # Sort descending
    feature_importances = dict(
        sorted(feature_importances.items(), key=lambda kv: kv[1], reverse=True)
    )

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "predicted_reasons": predicted_reasons,
        "feature_importances": feature_importances,
    }


def predict_batch(feature_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Run predict() for a list of feature dicts."""
    return [predict(f) for f in feature_list]
