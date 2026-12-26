import api from "./api";

export const sendMessage = async (message) => {
  const response = await api.post("/api/chat/", {
    message,
  });

  return response.data;
};

export const getRecommendations = async (budget) => {
  const response = await api.post(
    "/api/recommendations/",
    budget ? { budget } : {},
  );

  return response.data;
};