
import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach authentication token automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      if (config.url?.startsWith("/auth/")) {
        config.headers.Authorization = `Bearer ${token}`;
      } else {
        config.headers["X-Auth-Token"] = token;
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle API errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("Authentication failed. Please log in again.");
    }

    return Promise.reject(error);
  }
);

export default api;
