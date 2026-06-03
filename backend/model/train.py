"""
train.py - Generate synthetic e-commerce data and train return risk models.
Run once before starting the backend: python model/train.py
"""

import os
import sys
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import classification_report, roc_auc_score
import joblib

# ── Ensure output dir exists ──────────────────────────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = SCRIPT_DIR

os.makedirs(MODEL_DIR, exist_ok=True)

RETURN_MODEL_PATH = os.path.join(MODEL_DIR, "return_model.pkl")
REASON_MODEL_PATH = os.path.join(MODEL_DIR, "reason_model.pkl")
ENCODER_PATH = os.path.join(MODEL_DIR, "category_encoder.pkl")
FEATURE_NAMES_PATH = os.path.join(MODEL_DIR, "feature_names.pkl")

# ── Categories ────────────────────────────────────────────────────────────────
CATEGORIES = [
    "Electronics", "Clothing", "Footwear", "Home & Kitchen",
    "Books", "Toys & Games", "Beauty & Personal Care",
    "Sports & Outdoors", "Automotive", "Jewelry"
]

RETURN_REASONS = [
    "Defective / Damaged",
    "Wrong item received",
    "Does not fit / Size issue",
    "Not as described",
    "Changed mind",
    "Better price elsewhere",
    "Arrived too late",
]

# ── Category-specific return probability offsets ──────────────────────────────
CATEGORY_BASE_RETURN = {
    "Electronics": 0.22,
    "Clothing": 0.30,
    "Footwear": 0.28,
    "Home & Kitchen": 0.15,
    "Books": 0.06,
    "Toys & Games": 0.12,
    "Beauty & Personal Care": 0.10,
    "Sports & Outdoors": 0.18,
    "Automotive": 0.09,
    "Jewelry": 0.20,
}


def generate_synthetic_data(n_samples: int = 1000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    categories = rng.choice(CATEGORIES, size=n_samples)
    seller_rating = np.clip(rng.normal(3.8, 0.7, n_samples), 1.0, 5.0)
    customer_return_rate = np.clip(rng.beta(2, 6, n_samples), 0.0, 1.0)
    product_price = np.clip(rng.lognormal(3.8, 1.0, n_samples), 5.0, 2000.0)
    avg_review_score = np.clip(rng.normal(3.9, 0.6, n_samples), 1.0, 5.0)
    days_since_purchase = rng.integers(1, 365, n_samples).astype(float)
    purchase_quantity = rng.integers(1, 6, n_samples).astype(float)
    order_value = product_price * purchase_quantity

    # Encode category
    le = LabelEncoder()
    le.fit(CATEGORIES)
    category_encoded = le.transform(categories).astype(float)

    # Build return probability from features
    base_prob = np.array([CATEGORY_BASE_RETURN[c] for c in categories])
    return_prob = (
        base_prob
        + 0.25 * customer_return_rate
        - 0.06 * (seller_rating - 1) / 4
        - 0.06 * (avg_review_score - 1) / 4
        + 0.04 * np.log1p(product_price) / np.log1p(2000)
        + 0.02 * (purchase_quantity - 1) / 4
        + rng.normal(0, 0.03, n_samples)
    )
    return_prob = np.clip(return_prob, 0.02, 0.95)
    is_returned = rng.binomial(1, return_prob, n_samples)

    # Assign return reason (only meaningful when returned)
    reason_probs = {
        "Electronics":              [0.35, 0.15, 0.05, 0.20, 0.10, 0.08, 0.07],
        "Clothing":                 [0.10, 0.10, 0.40, 0.15, 0.12, 0.08, 0.05],
        "Footwear":                 [0.10, 0.10, 0.45, 0.15, 0.10, 0.05, 0.05],
        "Home & Kitchen":           [0.30, 0.20, 0.05, 0.25, 0.10, 0.05, 0.05],
        "Books":                    [0.15, 0.20, 0.05, 0.25, 0.20, 0.10, 0.05],
        "Toys & Games":             [0.25, 0.20, 0.10, 0.20, 0.15, 0.05, 0.05],
        "Beauty & Personal Care":   [0.20, 0.15, 0.10, 0.25, 0.15, 0.10, 0.05],
        "Sports & Outdoors":        [0.20, 0.15, 0.20, 0.20, 0.15, 0.05, 0.05],
        "Automotive":               [0.30, 0.25, 0.05, 0.20, 0.10, 0.05, 0.05],
        "Jewelry":                  [0.15, 0.15, 0.10, 0.30, 0.15, 0.10, 0.05],
    }
    return_reason_idx = np.array([
        rng.choice(len(RETURN_REASONS), p=reason_probs[cat])
        for cat in categories
    ])

    df = pd.DataFrame({
        "category_encoded": category_encoded,
        "seller_rating": seller_rating,
        "customer_return_rate": customer_return_rate,
        "product_price": product_price,
        "avg_review_score": avg_review_score,
        "days_since_purchase": days_since_purchase,
        "purchase_quantity": purchase_quantity,
        "order_value": order_value,
        "is_returned": is_returned,
        "return_reason_idx": return_reason_idx,
        "category": categories,
    })

    return df, le


FEATURE_COLS = [
    "category_encoded",
    "seller_rating",
    "customer_return_rate",
    "product_price",
    "avg_review_score",
    "days_since_purchase",
    "purchase_quantity",
    "order_value",
]


def train_models():
    print("Generating synthetic dataset …")
    df, le = generate_synthetic_data(n_samples=1500)

    X = df[FEATURE_COLS].values
    y_return = df["is_returned"].values
    y_reason = df["return_reason_idx"].values

    X_train, X_test, y_ret_train, y_ret_test, y_rea_train, y_rea_test = train_test_split(
        X, y_return, y_reason, test_size=0.2, random_state=42, stratify=y_return
    )

    # ── Return Risk Model ────────────────────────────────────────────────────
    print("Training return risk model …")
    param_grid = {
        "n_estimators": [100, 200],
        "max_depth": [6, 10, None],
        "min_samples_split": [2, 5],
        "class_weight": ["balanced"],
    }
    rf_base = RandomForestClassifier(random_state=42, n_jobs=-1)
    grid_search = GridSearchCV(
        rf_base, param_grid, cv=5, scoring="roc_auc", n_jobs=-1, verbose=1
    )
    grid_search.fit(X_train, y_ret_train)
    return_model = grid_search.best_estimator_

    y_pred_proba = return_model.predict_proba(X_test)[:, 1]
    auc = roc_auc_score(y_ret_test, y_pred_proba)
    print(f"Return Model AUC-ROC: {auc:.4f}")
    print(f"Best params: {grid_search.best_params_}")
    print(classification_report(y_ret_test, return_model.predict(X_test)))

    # ── Reason Model ─────────────────────────────────────────────────────────
    print("Training return reason model …")
    # Use only returned samples for reason training
    mask_train = y_ret_train == 1
    mask_test = y_ret_test == 1

    if mask_train.sum() > 10:
        reason_rf = RandomForestClassifier(
            n_estimators=150, max_depth=8, random_state=42,
            class_weight="balanced", n_jobs=-1
        )
        reason_rf.fit(X_train[mask_train], y_rea_train[mask_train])
        print("Reason model report:")
        print(classification_report(
            y_rea_test[mask_test], reason_rf.predict(X_test[mask_test]),
            labels=list(range(len(RETURN_REASONS))),
            target_names=RETURN_REASONS,
            zero_division=0
        ))
    else:
        # Fallback: train on all data
        reason_rf = RandomForestClassifier(
            n_estimators=150, max_depth=8, random_state=42,
            class_weight="balanced", n_jobs=-1
        )
        reason_rf.fit(X_train, y_rea_train)

    # ── Save artifacts ────────────────────────────────────────────────────────
    joblib.dump(return_model, RETURN_MODEL_PATH)
    joblib.dump(reason_rf, REASON_MODEL_PATH)
    joblib.dump(le, ENCODER_PATH)
    joblib.dump(FEATURE_COLS, FEATURE_NAMES_PATH)

    print(f"\n✅ Models saved:")
    print(f"   {RETURN_MODEL_PATH}")
    print(f"   {REASON_MODEL_PATH}")
    print(f"   {ENCODER_PATH}")
    print(f"   {FEATURE_NAMES_PATH}")

    return return_model, reason_rf, le


if __name__ == "__main__":
    train_models()
