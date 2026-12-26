
import csv
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/restaurants",
    tags=["Restaurants"]
)

BASE_DIR = Path(__file__).resolve().parents[3]
RESTAURANTS_FILE = BASE_DIR / "data" / "restaurants.csv"


# Load restaurant dataset
def load_restaurants():
    if not RESTAURANTS_FILE.exists():
        raise HTTPException(
            status_code=500,
            detail="Restaurant dataset not found"
        )

    with open(
        RESTAURANTS_FILE,
        "r",
        encoding="utf-8-sig",
        newline=""
    ) as file:
        reader = csv.DictReader(file)
        return list(reader)


# Get all restaurants with optional filters
@router.get("/")
def get_restaurants(
    search: str | None = None,
    city: str | None = None,
    cuisine: str | None = None,
    min_rating: float | None = Query(default=None, ge=0, le=5),
    is_open: bool | None = None
):
    restaurants = load_restaurants()

    if search:
        restaurants = [
            restaurant for restaurant in restaurants
            if search.lower() in restaurant["name"].lower()
        ]

    if city:
        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["city"].lower() == city.lower()
        ]

    if cuisine:
        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["cuisine"].lower() == cuisine.lower()
        ]

    if min_rating is not None:
        restaurants = [
            restaurant for restaurant in restaurants
            if float(restaurant["rating"]) >= min_rating
        ]

    if is_open is not None:
        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["is_open"].lower() == str(is_open).lower()
        ]

    return {
        "count": len(restaurants),
        "restaurants": restaurants
    }


# Get restaurant by ID
@router.get("/{restaurant_id}")
def get_restaurant(restaurant_id: str):
    restaurants = load_restaurants()

    for restaurant in restaurants:
        if restaurant["id"] == restaurant_id:
            return restaurant

    raise HTTPException(
        status_code=404,
        detail="Restaurant not found"
    )


# Get dishes belonging to a restaurant
@router.get("/{restaurant_id}/dishes")
def get_restaurant_dishes(restaurant_id: str):
    restaurants = load_restaurants()

    restaurant = next(
        (
            item for item in restaurants
            if item["id"] == restaurant_id
        ),
        None
    )

    if restaurant is None:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found"
        )

    from backend.app.routers.dishes import load_dishes

    dishes = load_dishes()

    restaurant_dishes = [
        dish for dish in dishes
        if dish["restaurant_id"] == restaurant_id
    ]

    return {
        "restaurant": restaurant["name"],
        "restaurant_id": restaurant_id,
        "count": len(restaurant_dishes),
        "dishes": restaurant_dishes
    }
