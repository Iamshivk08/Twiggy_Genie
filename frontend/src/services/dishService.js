import api from "./api";

export const getDishes = async (filters = {}) => {
  const response = await api.get("/api/dishes/", {
    params: filters,
  });

  return response.data;
};

export const getDishesByRestaurant = async (restaurantId) => {
  const response = await api.get(`/api/dishes/restaurant/${restaurantId}`);

  return response.data;
};
