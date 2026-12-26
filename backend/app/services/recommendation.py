def recommend_dishes(dishes, diet, allergens, budget):

    recommended = []

    for dish in dishes:

        # 1. Check diet preference
        if dish["veg_type"].lower() != diet.lower():
            continue

        # 2. Check budget
        if float(dish["price"]) > budget:
            continue

        # 3. Check allergens
        dish_allergens = [
            item.strip().lower()
            for item in dish["allergens"].split(",")
            if item.strip()
        ]

        user_allergens = [
            item.strip().lower()
            for item in allergens
        ]

        if any(
            allergen in dish_allergens
            for allergen in user_allergens
        ):
            continue

        recommended.append(dish)

    # 4. Highest-rated dishes first
    recommended.sort(
        key=lambda dish: float(dish["rating"]),
        reverse=True
    )

    return recommended