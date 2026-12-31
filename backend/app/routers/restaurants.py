
import csv
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

router = APIRouter(
    prefix="/api/restaurants",
    tags=["Restaurants"]
)

BASE_DIR = Path(__file__).resolve().parents[3]
RESTAURANTS_FILE = BASE_DIR / "data" / "restaurants.csv"


# Convert CSV string values into correct Python types
def convert_restaurant_types(restaurant):
    return {
        "id": restaurant.get("id", ""),
        "name": restaurant.get("name", ""),
        "city": restaurant.get("city", ""),
        "cuisine": restaurant.get("cuisine", ""),
        "description": restaurant.get("description", ""),
        "lat": float(restaurant["lat"]) if restaurant.get("lat") else None,
        "lng": float(restaurant["lng"]) if restaurant.get("lng") else None,
        "rating": float(restaurant["rating"]) if restaurant.get("rating") else None,
        "open_hours": restaurant.get("open_hours", ""),
        "is_open": restaurant.get("is_open", "").strip().lower() == "true",
        "price_band": int(restaurant["price_band"]) if restaurant.get("price_band") else None
    }


# Load restaurant dataset
def load_restaurants():
    if not RESTAURANTS_FILE.exists():
        raise HTTPException(
            status_code=500,
            detail="Restaurant dataset not found"
        )

    try:
        with open(
            RESTAURANTS_FILE,
            "r",
            encoding="utf-8-sig",
            newline=""
        ) as file:
            reader = csv.DictReader(file)

            return [
                convert_restaurant_types(restaurant)
                for restaurant in reader
            ]

    except (ValueError, KeyError) as error:
        raise HTTPException(
            status_code=500,
            detail=f"Invalid restaurant dataset: {str(error)}"
        )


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
        search = search.strip().lower()

        restaurants = [
            restaurant for restaurant in restaurants
            if search in restaurant["name"].lower()
        ]

    if city:
        city = city.strip().lower()

        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["city"].lower() == city
        ]

    if cuisine:
        cuisine = cuisine.strip().lower()

        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["cuisine"].lower() == cuisine
        ]

    if min_rating is not None:
        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["rating"] is not None
            and restaurant["rating"] >= min_rating
        ]

    if is_open is not None:
        restaurants = [
            restaurant for restaurant in restaurants
            if restaurant["is_open"] == is_open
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
        if restaurant["id"].lower() == restaurant_id.lower():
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
            if item["id"].lower() == restaurant_id.lower()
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
        if dish["restaurant_id"] == restaurant["id"]
    ]

    return {
        "restaurant": restaurant["name"],
        "restaurant_id": restaurant["id"],
        "count": len(restaurant_dishes),
        "dishes": restaurant_dishes
    }
