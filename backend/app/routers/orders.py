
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


def authenticate(x_auth_token: str | None, db: Session):
    return get_current_user(x_auth_token, db)


# Preview order before checkout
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
    ).all()

    if not cart_items:
        raise HTTPException(
            status_code=400,
            detail="Your cart is empty"
        )

    items = [
        serialize_cart_item(item)
        for item in cart_items
    ]

    total_items = sum(item["quantity"] for item in items)
    total_price = sum(item["item_total"] for item in items)

    return {
        "message": "Order preview generated",
        "items": items,
        "total_items": total_items,
        "total_price": round(total_price, 2)
    }


# Create a pending order
# IMPORTANT: Cart is NOT cleared here.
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
        cart_items = (
            db.query(CartItem)
            .filter(CartItem.user_id == user_id)
            .with_for_update()
            .all()
        )

        if not cart_items:
            raise HTTPException(
                status_code=400,
                detail="Cannot place an empty order"
            )

        items = [
            serialize_cart_item(item)
            for item in cart_items
        ]

        total_items = sum(item["quantity"] for item in items)
        total_price = sum(item["item_total"] for item in items)

        order = Order(
            user_id=user_id,
            items=items,
            total_items=total_items,
            total_price=round(total_price, 2),
            status="pending_payment"
        )

        db.add(order)
        db.commit()
        db.refresh(order)

        return {
            "message": "Order created. Proceed to payment.",
            "order_id": order.id,
            "total_items": order.total_items,
            "total_price": order.total_price,
            "status": order.status
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create order"
        )


# View customer order history
@router.get("/history")
def order_history(
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):
    user_id = authenticate(x_auth_token, db)

    orders = (
        db.query(Order)
        .filter(Order.user_id == user_id)
        .order_by(Order.id.desc())
        .all()
    )

    return {
        "count": len(orders),
        "orders": [
            {
                "order_id": order.id,
                "items": order.items,
                "total_items": order.total_items,
                "total_price": order.total_price,
                "status": order.status,
                "created_at": order.created_at
            }
            for order in orders
        ]
    }


# Track a particular order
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

    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return {
        "order_id": order.id,
        "items": order.items,
        "total_items": order.total_items,
        "total_price": order.total_price,
        "status": order.status,
        "created_at": order.created_at
    }


# Cancel an unpaid or placed order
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

    order = db.query(Order).filter(
        Order.id == order_id,
        Order.user_id == user_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if order.status not in ("placed", "pending_payment"):
        raise HTTPException(
            status_code=400,
            detail="This order cannot be cancelled"
        )

    try:
        order.status = "cancelled"
        db.commit()
        db.refresh(order)

        return {
            "message": "Order cancelled successfully",
            "order_id": order.id,
            "status": order.status
        }

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to cancel order"
        )
