
from fastapi import APIRouter, Header, HTTPException, Depends
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from backend.app.database import get_db
from backend.app.models.order import Order
from backend.app.models.cart import CartItem
from backend.app.routers.cart import (
    get_current_user,
    serialize_cart_item
)

router = APIRouter(
    prefix="/api/orders",
    tags=["Orders"]
)


# Authenticate customer using existing cart authentication
def authenticate(
    x_auth_token: str | None,
    db: Session
):
    return get_current_user(x_auth_token, db)


# Standard order response
def serialize_order(order: Order):
    return {
        "order_id": order.id,
        "items": order.items,
        "total_items": order.total_items,
        "total_price": round(float(order.total_price), 2),
        "status": order.status,
        "created_at": order.created_at
    }


# Find an order belonging to the logged-in customer
def get_customer_order(
    order_id: int,
    user_id: int,
    db: Session
):
    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return order


# --------------------------------------------------
# 1. PREVIEW ORDER
# --------------------------------------------------

@router.get("/preview")
def preview_order(
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):
    user_id = authenticate(x_auth_token, db)

    cart_items = db.query(CartItem).filter(
        CartItem.user_id == user_id
    ).order_by(CartItem.id.asc()).all()

    if not cart_items:
        raise HTTPException(
            status_code=400,
            detail="Your cart is empty"
        )

    items = [
        serialize_cart_item(item)
        for item in cart_items
    ]

    total_items = sum(
        item["quantity"] for item in items
    )

    subtotal = round(
        sum(item["item_total"] for item in items),
        2
    )

    return {
        "message": "Order preview generated successfully",
        "items": items,
        "total_items": total_items,
        "subtotal": subtotal,
        "total_price": subtotal
    }


# --------------------------------------------------
# 2. PLACE ORDER
# --------------------------------------------------

@router.post("/place")
def place_order(
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):
    user_id = authenticate(x_auth_token, db)

    try:
        # Lock cart rows while creating the order
        cart_items = (
            db.query(CartItem)
            .filter(CartItem.user_id == user_id)
            .order_by(CartItem.id.asc())
            .with_for_update()
            .all()
        )

        if not cart_items:
            raise HTTPException(
                status_code=400,
                detail="Cannot place an order with an empty cart"
            )

        # Save a snapshot of cart items
        items = [
            serialize_cart_item(item)
            for item in cart_items
        ]

        total_items = sum(
            item["quantity"] for item in items
        )

        total_price = round(
            sum(item["item_total"] for item in items),
            2
        )

        if total_price <= 0:
            raise HTTPException(
                status_code=400,
                detail="Order total must be greater than zero"
            )

        order = Order(
            user_id=user_id,
            items=items,
            total_items=total_items,
            total_price=total_price,
            status="pending_payment"
        )

        db.add(order)
        db.commit()
        db.refresh(order)

        return {
            "message": "Order created successfully. Proceed to payment.",
            **serialize_order(order)
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Database error while creating order"
        )


# --------------------------------------------------
# 3. CUSTOMER ORDER HISTORY
# --------------------------------------------------

@router.get("/history")
def order_history(
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):
    user_id = authenticate(x_auth_token, db)

    try:
        orders = (
            db.query(Order)
            .filter(Order.user_id == user_id)
            .order_by(Order.created_at.desc(), Order.id.desc())
            .all()
        )

        return {
            "count": len(orders),
            "orders": [
                serialize_order(order)
                for order in orders
            ]
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve order history"
        )


# --------------------------------------------------
# 4. TRACK ORDER
# --------------------------------------------------

@router.get("/{order_id}")
def track_order(
    order_id: int,
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):
    user_id = authenticate(x_auth_token, db)

    order = get_customer_order(
        order_id,
        user_id,
        db
    )

    return {
        "message": "Order details retrieved successfully",
        **serialize_order(order)
    }


# --------------------------------------------------
# 5. CANCEL UNPAID ORDER
# --------------------------------------------------

@router.put("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):
    user_id = authenticate(x_auth_token, db)

    try:
        order = (
            db.query(Order)
            .filter(
                Order.id == order_id,
                Order.user_id == user_id
            )
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Order not found"
            )

        # Paid orders need a refund workflow.
        if order.status == "placed":
            raise HTTPException(
                status_code=400,
                detail="Paid orders cannot be cancelled through this endpoint. Refund processing is required."
            )

        if order.status != "pending_payment":
            raise HTTPException(
                status_code=400,
                detail="Only unpaid pending orders can be cancelled"
            )

        order.status = "cancelled"

        db.commit()
        db.refresh(order)

        return {
            "message": "Unpaid order cancelled successfully",
            "order_id": order.id,
            "status": order.status
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to cancel order"
        )
