from mcp.server.fastmcp import FastMCP

mcp = FastMCP("Twiggy Genie")

@mcp.tool()
def search_dishes(query: str) -> str:
    """Search for food dishes."""
    dishes = ["Pizza", "Burger", "Biryani", "Pasta", "Dosa"]
    results = [d for d in dishes if query.lower() in d.lower()]
    return ", ".join(results) if results else "No dishes found"

@mcp.tool()
def search_restaurants(city: str) -> str:
    """Search restaurants by city."""
    return f"Searching restaurants in {city}"

@mcp.tool()
def get_restaurant_menu(restaurant: str) -> str:
    """Get a restaurant menu."""
    return f"Menu requested for {restaurant}"

if __name__ == "__main__":
    mcp.run()