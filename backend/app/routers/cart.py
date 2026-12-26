import hashlib

from fastapi import (
    APIRouter,
    HTTPException,
    Header,
    Depends
)
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.cart import CartItem
from backend.app.routers.dishes import load_dishes


router = APIRouter(
    prefix="/api/cart",
    tags=["Shopping Cart"]
)


# Request model
class CartItemRequest(BaseModel):
    dish_id: str = Field(min_length=1)
    quantity: int = Field(default=1, ge=1)


# Authenticate customer using existing login token
def get_current_user(
    x_auth_token: str | None,
    db: Session
):
    if not x_auth_token:
        raise HTTPException(
            status_code=401,
            detail="Authentication token required"
        )

    token = x_auth_token.strip()

    token_hash = hashlib.sha256(
        token.encode()
    ).hexdigest()

    user = db.query(User).filter(
        User.token_hash == token_hash
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )

    return user.id


# Find dish in existing CSV dataset
def find_dish(dish_id: str):

    dishes = load_dishes()

    for dish in dishes:
        if str(dish.get("id", "")).strip() == dish_id:
            return dish

    raise HTTPException(
        status_code=404,
        detail=f"Dish {dish_id} not found"
    )


# Validate and read dish price
def get_dish_price(dish: dict) -> float:

    try:
        price = float(dish.get("price", 0))
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=500,
            detail="Invalid dish price in dataset"
        )

    if price < 0:
        raise HTTPException(
            status_code=500,
            detail="Dish price cannot be negative"
        )

    return price


# Format cart item response
def serialize_cart_item(item: CartItem):

    return {
        "id": item.id,
        "dish_id": item.dish_id,
        "dish_name": item.dish_name,
        "price": item.price,
        "quantity": item.quantity,
        "item_total": round(
            item.price * item.quantity,
            2
        )
    }


# Add dish to cart
@router.post("/add")
def add_to_cart(
    item: CartItemRequest,
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):

    user_id = get_current_user(
        x_auth_token,
        db
    )

    dish = find_dish(item.dish_id)
    price = get_dish_price(dish)

    cart_item = db.query(CartItem).filter(
        CartItem.user_id == user_id,
        CartItem.dish_id == item.dish_id
    ).first()

    if cart_item:

        cart_item.quantity += item.quantity

    else:

        cart_item = CartItem(
            user_id=user_id,
            dish_id=item.dish_id,
            dish_name=dish.get("name", "Unknown Dish"),
            price=price,
            quantity=item.quantity
        )

        db.add(cart_item)

    try:
        db.commit()
        db.refresh(cart_item)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to add dish to cart"
        )

    return {
        "message": "Dish added to cart",
        "cart_item": serialize_cart_item(cart_item)
    }


# View logged-in customer's cart
@router.get("/")
def view_cart(
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):

    user_id = get_current_user(
        x_auth_token,
        db
    )

    cart_items = db.query(CartItem).filter(
        CartItem.user_id == user_id
    ).order_by(
        CartItem.created_at.desc()
    ).all()

    items = [
        serialize_cart_item(item)
        for item in cart_items
    ]

    total_items = sum(
        item["quantity"]
        for item in items
    )

    subtotal = sum(
        item["item_total"]
        for item in items
    )

    return {
        "items": items,
        "total_items": total_items,
        "total_price": round(subtotal, 2),
        "subtotal": round(subtotal, 2)
    }


# Update item quantity
@router.put("/update")
def update_cart(
    item: CartItemRequest,
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):

    user_id = get_current_user(
        x_auth_token,
        db
    )

    cart_item = db.query(CartItem).filter(
        CartItem.user_id == user_id,
        CartItem.dish_id == item.dish_id
    ).first()

    if not cart_item:
        raise HTTPException(
            status_code=404,
            detail="Dish not found in cart"
        )

    cart_item.quantity = item.quantity

    try:
        db.commit()
        db.refresh(cart_item)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update cart"
        )

    return {
        "message": "Cart updated",
        "cart_item": serialize_cart_item(cart_item)
    }


# Remove one dish from cart
@router.delete("/remove/{dish_id}")
def remove_from_cart(
    dish_id: str,
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):

    user_id = get_current_user(
        x_auth_token,
        db
    )

    cart_item = db.query(CartItem).filter(
        CartItem.user_id == user_id,
        CartItem.dish_id == dish_id
    ).first()

    if not cart_item:
        raise HTTPException(
            status_code=404,
            detail="Dish not found in cart"
        )

    removed_item = serialize_cart_item(cart_item)

    try:
        db.delete(cart_item)
        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to remove cart item"
        )

    return {
        "message": "Dish removed from cart",
        "removed_item": removed_item
    }


# Clear logged-in customer's cart
@router.delete("/clear")
def clear_cart(
    x_auth_token: str | None = Header(
        default=None,
        alias="X-Auth-Token"
    ),
    db: Session = Depends(get_db)
):

    user_id = get_current_user(
        x_auth_token,
        db
    )

    try:
        db.query(CartItem).filter(
            CartItem.user_id == user_id
        ).delete(synchronize_session=False)

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to clear cart"
        )

    return {
        "message": "Cart cleared successfully"
    }