
from sqlalchemy import (
    Column,
    Integer,
    String,
    ForeignKey,
    DateTime
)
from sqlalchemy.sql import func

from backend.app.database import Base


class Payment(Base):
    __tablename__ = "payments"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False
    )

    order_id = Column(
        Integer,
        ForeignKey("orders.id"),
        nullable=False,
        index=True
    )

    razorpay_order_id = Column(
        String(100),
        unique=True,
        nullable=False
    )

    razorpay_payment_id = Column(
        String(100),
        unique=True,
        nullable=True
    )

    amount = Column(
        Integer,
        nullable=False
    )

    currency = Column(
        String(10),
        default="INR",
        nullable=False
    )

    status = Column(
        String(30),
        default="created",
        nullable=False
    )

    payment_method = Column(
        String(50),
        nullable=True
    )

    error_description = Column(
        String(500),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )
