
import csv
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/dishes",
    tags=["Dishes"]
)

BASE_DIR = Path(__file__).resolve().parents[3]
DISHES_FILE = BASE_DIR / "data" / "dishes.csv"


def load_dishes():
    if not DISHES_FILE.exists():
        raise HTTPException(
            status_code=500,
            detail="Dishes dataset not found"
        )

    with open(
        DISHES_FILE,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:
        reader = csv.DictReader(file)
        return list(reader)


@router.get("/")
def get_dishes(
    search: str | None = None,
    diet: str | None = None,
    max_price: float | None = Query(default=None, ge=0)
):
    dishes = load_dishes()

    if search:
        dishes = [
            dish for dish in dishes
            if search.lower() in dish.get("name", "").lower()
        ]

    if diet:
        dishes = [
            dish for dish in dishes
            if dish.get("veg_type", "").lower() == diet.lower()
        ]

    if max_price is not None:
        dishes = [
            dish for dish in dishes
            if float(dish.get("price", 0)) <= max_price
        ]

    return {
        "count": len(dishes),
        "dishes": dishes
    }


@router.get("/restaurant/{restaurant_id}")
def get_restaurant_dishes(restaurant_id: str):
    dishes = load_dishes()

    filtered_dishes = [
        dish for dish in dishes
        if dish.get("restaurant_id") == restaurant_id
    ]

    return {
        "restaurant_id": restaurant_id,
        "count": len(filtered_dishes),
        "dishes": filtered_dishes
    }
