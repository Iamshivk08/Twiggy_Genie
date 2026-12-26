import api from "./api";

export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);

  localStorage.setItem("access_token", response.data.access_token);

  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);

  localStorage.setItem("access_token", response.data.access_token);

  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const logoutUser = async () => {
  try {
    const response = await api.post("/auth/logout");
    return response.data;
  } finally {
    localStorage.removeItem("access_token");
  }
};
