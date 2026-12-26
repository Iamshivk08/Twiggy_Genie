import api from "./api";

export const getRestaurants = async (filters = {}) => {
  const response = await api.get("/api/restaurants/", {
    params: filters,
  });

  return response.data;
};

export const getRestaurant = async (id) => {
  const response = await api.get(`/api/restaurants/${id}`);
  return response.data;
};

export const getRestaurantDishes = async (id) => {
  const response = await api.get(`/api/restaurants/${id}/dishes`);

  return response.data;
};
