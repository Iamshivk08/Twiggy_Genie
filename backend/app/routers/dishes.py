
import csv
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/dishes",
    tags=["Dishes"]
)

BASE_DIR = Path(__file__).resolve().parents[3]
DISHES_FILE = BASE_DIR / "data" / "dishes.csv"


# Convert CSV values into correct Python types
def convert_dish_types(dish):
    return {
        "id": dish.get("id", ""),
        "restaurant_id": dish.get("restaurant_id", ""),
        "name": dish.get("name", ""),
        "veg_type": dish.get("veg_type", "").strip().lower(),
        "jain_friendly": dish.get("jain_friendly", "").strip().lower() == "true",
        "spice_level": int(dish["spice_level"]) if dish.get("spice_level") else None,
        "allergens": [
            item.strip()
            for item in dish.get("allergens", "").split(";")
            if item.strip()
        ],
        "price": float(dish["price"]) if dish.get("price") else None,
        "prep_minutes": int(dish["prep_minutes"]) if dish.get("prep_minutes") else None,
        "rating": float(dish["rating"]) if dish.get("rating") else None
    }


# Load dishes dataset
def load_dishes():
    if not DISHES_FILE.exists():
        raise HTTPException(
            status_code=500,
            detail="Dishes dataset not found"
        )

    try:
        with open(
            DISHES_FILE,
            "r",
            encoding="utf-8-sig",
            newline=""
        ) as file:
            reader = csv.DictReader(file)

            return [
                convert_dish_types(dish)
                for dish in reader
            ]

    except (ValueError, KeyError) as error:
        raise HTTPException(
            status_code=500,
            detail=f"Invalid dishes dataset: {str(error)}"
        )


# Get all dishes with optional filters
@router.get("/")
def get_dishes(
    search: str | None = None,
    diet: str | None = None,
    max_price: float | None = Query(default=None, ge=0)
):
    dishes = load_dishes()

    # Search by dish name or dish ID
    if search:
        search = search.strip().lower()

        dishes = [
            dish for dish in dishes
            if search in dish["name"].lower()
            or search in dish["id"].lower()
        ]

    # Filter by veg or nonveg
    if diet:
        diet = diet.strip().lower()

        dishes = [
            dish for dish in dishes
            if dish["veg_type"] == diet
        ]

    # Filter by maximum price
    if max_price is not None:
        dishes = [
            dish for dish in dishes
            if dish["price"] is not None
            and dish["price"] <= max_price
        ]

    return {
        "count": len(dishes),
        "dishes": dishes
    }


# Get dishes belonging to a restaurant
@router.get("/restaurant/{restaurant_id}")
def get_restaurant_dishes(restaurant_id: str):
    dishes = load_dishes()

    filtered_dishes = [
        dish for dish in dishes
        if dish["restaurant_id"].lower() == restaurant_id.lower()
    ]

    return {
        "restaurant_id": restaurant_id,
        "count": len(filtered_dishes),
        "dishes": filtered_dishes
    }
