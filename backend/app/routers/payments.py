
import os
import hashlib
import logging
from pathlib import Path

import razorpay
from dotenv import load_dotenv

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.order import Order
from backend.app.models.payment import Payment
from backend.app.models.cart import CartItem


# Environment configuration
BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(BASE_DIR / ".env")

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/payments",
    tags=["Payments"]
)

KEY_ID = os.getenv("RAZORPAY_KEY_ID")
KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET")

client = None

if KEY_ID and KEY_SECRET:
    client = razorpay.Client(
        auth=(KEY_ID, KEY_SECRET)
    )


def get_razorpay_client():
    if not client:
        raise HTTPException(
            status_code=503,
            detail="Razorpay is not configured. Check backend environment variables."
        )
    return client


# Authentication
def get_current_user(
    x_auth_token: str = Header(..., alias="X-Auth-Token"),
    db: Session = Depends(get_db)
):
    token_hash = hashlib.sha256(
        x_auth_token.strip().encode("utf-8")
    ).hexdigest()

    user = db.query(User).filter(
        User.token_hash == token_hash
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )

    return user


# Verification request
class VerifyPaymentRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


# Create Razorpay order
@router.post("/create/{order_id}")
def create_payment(
    order_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    razorpay_client = get_razorpay_client()

    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user.id
    ).with_for_update().first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if order.status != "pending_payment":
        raise HTTPException(
            status_code=400,
            detail="Order is not awaiting payment"
        )

    paid_payment = db.query(Payment).filter(
        Payment.order_id == order.id,
        Payment.status == "paid"
    ).first()

    if paid_payment:
        raise HTTPException(
            status_code=400,
            detail="Order has already been paid"
        )

    existing_payment = db.query(Payment).filter(
        Payment.order_id == order.id,
        Payment.status == "created"
    ).first()

    if existing_payment:
        return {
            "message": "Existing payment order retrieved",
            "payment_id": existing_payment.id,
            "razorpay_order_id": existing_payment.razorpay_order_id,
            "key_id": KEY_ID,
            "amount": existing_payment.amount,
            "currency": existing_payment.currency
        }

    amount_paise = round(float(order.total_price) * 100)

    if amount_paise <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid order amount"
        )

    try:
        razorpay_order = razorpay_client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"twiggy_order_{order.id}"
        })

        payment = Payment(
            user_id=user.id,
            order_id=order.id,
            razorpay_order_id=razorpay_order["id"],
            amount=amount_paise,
            currency="INR",
            status="created"
        )

        db.add(payment)
        db.commit()
        db.refresh(payment)

        return {
            "message": "Payment order created successfully",
            "payment_id": payment.id,
            "razorpay_order_id": payment.razorpay_order_id,
            "key_id": KEY_ID,
            "amount": payment.amount,
            "currency": payment.currency
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as exc:
        db.rollback()
        logger.exception(
            "Razorpay order creation failed for order %s",
            order_id
        )
        raise HTTPException(
            status_code=502,
            detail="Unable to create Razorpay payment order. Check Razorpay credentials and backend logs."
        ) from exc


# Verify Razorpay payment
@router.post("/verify")
def verify_payment(
    data: VerifyPaymentRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    razorpay_client = get_razorpay_client()

    payment = db.query(Payment).filter(
        Payment.razorpay_order_id == data.razorpay_order_id,
        Payment.user_id == user.id
    ).with_for_update().first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Payment record not found"
        )

    if payment.status == "paid":
        if payment.razorpay_payment_id != data.razorpay_payment_id:
            raise HTTPException(
                status_code=409,
                detail="This payment order has already been verified with another payment ID"
            )

        return {
            "message": "Payment already verified",
            "payment_id": payment.id,
            "order_id": payment.order_id,
            "status": payment.status
        }

    if payment.status != "created":
        raise HTTPException(
            status_code=400,
            detail="Payment is not in a verifiable state"
        )

    order = db.query(Order).filter(
        Order.id == payment.order_id,
        Order.user_id == user.id
    ).with_for_update().first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Associated order not found"
        )

    if order.status != "pending_payment":
        raise HTTPException(
            status_code=400,
            detail="Order is not awaiting payment"
        )

    # Verify Razorpay signature
    try:
        razorpay_client.utility.verify_payment_signature({
            "razorpay_order_id": data.razorpay_order_id,
            "razorpay_payment_id": data.razorpay_payment_id,
            "razorpay_signature": data.razorpay_signature
        })

    except Exception as exc:
        db.rollback()
        logger.warning(
            "Payment signature verification failed for order %s",
            order.id
        )
        raise HTTPException(
            status_code=400,
            detail="Invalid Razorpay payment signature"
        ) from exc

    # Fetch actual payment details from Razorpay
    try:
        razorpay_payment = razorpay_client.payment.fetch(
            data.razorpay_payment_id
        )

    except Exception as exc:
        db.rollback()
        logger.exception(
            "Could not fetch Razorpay payment %s",
            data.razorpay_payment_id
        )
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve payment details from Razorpay"
        ) from exc

    # Validate payment belongs to the correct Razorpay order
    if razorpay_payment.get("order_id") != data.razorpay_order_id:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Payment does not belong to this Razorpay order"
        )

    # Validate amount and currency
    if int(razorpay_payment.get("amount", -1)) != payment.amount:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Payment amount does not match the order"
        )

    if razorpay_payment.get("currency") != payment.currency:
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail="Payment currency does not match"
        )

    # Only captured payments can complete the order
    if razorpay_payment.get("status") != "captured":
        db.rollback()
        raise HTTPException(
            status_code=400,
            detail=(
                "Payment is not captured yet. "
                "Current Razorpay status: "
                + str(razorpay_payment.get("status"))
            )
        )

    # Save successful payment
    try:
        payment.razorpay_payment_id = data.razorpay_payment_id
        payment.payment_method = razorpay_payment.get("method")
        payment.status = "paid"

        order.status = "placed"

        # Clear only unchanged items from the original order
        for ordered_item in order.items:
            matching_item = db.query(CartItem).filter(
                CartItem.user_id == user.id,
                CartItem.dish_id == str(ordered_item["dish_id"])
            ).first()

            if matching_item:
                same_quantity = (
                    matching_item.quantity == ordered_item["quantity"]
                )

                same_price = (
                    round(float(matching_item.price), 2)
                    == round(float(ordered_item["price"]), 2)
                )

                if same_quantity and same_price:
                    db.delete(matching_item)

        db.commit()
        db.refresh(payment)
        db.refresh(order)

        return {
            "message": "Payment verified successfully",
            "payment_id": payment.id,
            "order_id": order.id,
            "payment_status": payment.status,
            "order_status": order.status
        }

    except SQLAlchemyError as exc:
        db.rollback()
        logger.exception(
            "Database error while saving payment for order %s",
            order.id
        )
        raise HTTPException(
            status_code=500,
            detail="Unable to save payment confirmation"
        ) from exc


# Get payment details
@router.get("/{payment_id}")
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    payment = db.query(Payment).filter(
        Payment.id == payment_id,
        Payment.user_id == user.id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Payment not found"
        )

    return {
        "payment_id": payment.id,
        "order_id": payment.order_id,
        "amount": payment.amount,
        "currency": payment.currency,
        "status": payment.status,
        "razorpay_order_id": payment.razorpay_order_id,
        "razorpay_payment_id": payment.razorpay_payment_id,
        "payment_method": payment.payment_method
    }
