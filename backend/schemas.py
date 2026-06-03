from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# ─── Customer Schemas ───────────────────────────────────────────────────────

class CustomerBase(BaseModel):
    name: str
    email: str
    total_orders: int = 0
    return_count: int = 0


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    total_orders: Optional[int] = None
    return_count: Optional[int] = None


class CustomerResponse(CustomerBase):
    id: int
    created_at: datetime
    return_rate: float = 0.0

    class Config:
        from_attributes = True


# ─── Product Schemas ─────────────────────────────────────────────────────────

class ProductBase(BaseModel):
    name: str
    category: str
    price: float
    avg_rating: float = Field(default=3.5, ge=1.0, le=5.0)
    total_reviews: int = 0
    return_rate: float = Field(default=0.0, ge=0.0, le=1.0)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    avg_rating: Optional[float] = None
    total_reviews: Optional[int] = None
    return_rate: Optional[float] = None


class ProductResponse(ProductBase):
    id: int

    class Config:
        from_attributes = True


# ─── Order Schemas ────────────────────────────────────────────────────────────

class OrderBase(BaseModel):
    customer_id: int
    product_id: int
    quantity: int = Field(default=1, ge=1)
    price_paid: float = Field(gt=0)
    status: str = "delivered"
    is_returned: bool = False
    return_reason: Optional[str] = None


class OrderCreate(OrderBase):
    pass


class OrderUpdate(BaseModel):
    quantity: Optional[int] = None
    price_paid: Optional[float] = None
    status: Optional[str] = None
    is_returned: Optional[bool] = None
    return_reason: Optional[str] = None


class OrderResponse(OrderBase):
    id: int
    purchase_date: datetime
    customer: Optional[CustomerResponse] = None
    product: Optional[ProductResponse] = None

    class Config:
        from_attributes = True


# ─── Prediction Schemas ───────────────────────────────────────────────────────

class PredictionRequest(BaseModel):
    customer_return_rate: float = Field(ge=0.0, le=1.0, description="Customer's historical return rate (0.0-1.0)")
    product_category: str = Field(description="Product category (e.g., Electronics, Clothing)")
    product_price: float = Field(gt=0, description="Product price in USD")
    seller_rating: float = Field(ge=1.0, le=5.0, description="Seller rating (1.0-5.0)")
    avg_review_score: float = Field(ge=1.0, le=5.0, description="Average product review score (1.0-5.0)")
    purchase_quantity: int = Field(ge=1, description="Number of items purchased")
    order_value: Optional[float] = None
    days_since_purchase: Optional[int] = Field(default=1, ge=0)
    order_id: Optional[int] = None


class PredictionResponse(BaseModel):
    risk_score: float = Field(description="Risk score 0-100")
    risk_level: str = Field(description="Low / Medium / High")
    predicted_reasons: List[str]
    feature_importances: Dict[str, float]
    order_id: Optional[int] = None
    prediction_id: Optional[int] = None

    class Config:
        from_attributes = True


class ReturnPredictionResponse(BaseModel):
    id: int
    order_id: int
    risk_score: float
    risk_level: str
    predicted_reasons: Optional[List[str]] = None
    shap_values: Optional[Dict[str, float]] = None
    feature_importances: Optional[Dict[str, float]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Stats Schemas ────────────────────────────────────────────────────────────

class StatsResponse(BaseModel):
    total_orders: int
    total_predictions: int
    high_risk_count: int
    medium_risk_count: int
    low_risk_count: int
    avg_risk_score: float
    return_rate: float
    money_at_risk: float
    category_risk: List[Dict[str, Any]]
    recent_predictions: List[Dict[str, Any]]
    risk_trend: List[Dict[str, Any]]


# ─── Pagination ───────────────────────────────────────────────────────────────

class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    size: int
    pages: int
