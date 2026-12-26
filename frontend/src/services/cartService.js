
import api from "./api";

// 1. View cart
export const getCart = async () => {
  const response = await api.get("/api/cart/");
  return response.data;
};

// 2. Add item to cart
export const addToCart = async (dishId, quantity = 1) => {
  const response = await api.post("/api/cart/add", {
    dish_id: String(dishId),
    quantity,
  });

  return response.data;
};

// 3. Update item quantity
export const updateCart = async (dishId, quantity) => {
  const response = await api.put("/api/cart/update", {
    dish_id: String(dishId),
    quantity,
  });

  return response.data;
};

// 4. Remove individual item
export const removeFromCart = async (dishId) => {
  const response = await api.delete(
    `/api/cart/remove/${encodeURIComponent(dishId)}`
  );

  return response.data;
};

// 5. Clear entire cart
export const clearCart = async () => {
  const response = await api.delete("/api/cart/clear");
  return response.data;
};
