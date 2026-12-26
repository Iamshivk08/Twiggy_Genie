import api from "./api";

export const getDishes = async (filters = {}) => {
  const response = await api.get("/dishes/", {
    params: filters,
  });

  return response.data;
};

export const getRestaurantDishes = async (restaurantId) => {
  const response = await api.get(`/dishes/restaurant/${restaurantId}`);

  return response.data;
};
