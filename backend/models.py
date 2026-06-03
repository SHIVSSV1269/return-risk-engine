from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    total_orders = Column(Integer, default=0)
    return_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    orders = relationship("Order", back_populates="customer")

    @property
    def return_rate(self):
        if self.total_orders == 0:
            return 0.0
        return round(self.return_count / self.total_orders, 4)


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    category = Column(String(100), nullable=False)
    price = Column(Float, nullable=False)
    avg_rating = Column(Float, default=3.5)
    total_reviews = Column(Integer, default=0)
    return_rate = Column(Float, default=0.0)

    orders = relationship("Order", back_populates="product")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Integer, default=1)
    price_paid = Column(Float, nullable=False)
    purchase_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(50), default="delivered")
    is_returned = Column(Boolean, default=False)
    return_reason = Column(String(255), nullable=True)

    customer = relationship("Customer", back_populates="orders")
    product = relationship("Product", back_populates="orders")
    prediction = relationship("ReturnPrediction", back_populates="order", uselist=False)


class ReturnPrediction(Base):
    __tablename__ = "return_predictions"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, unique=True)
    risk_score = Column(Float, nullable=False)
    risk_level = Column(String(20), nullable=False)
    predicted_reasons = Column(JSON, nullable=True)
    shap_values = Column(JSON, nullable=True)
    feature_importances = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    order = relationship("Order", back_populates="prediction")
