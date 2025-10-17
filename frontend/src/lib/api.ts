// src/lib/api.ts
import axios, { AxiosInstance } from "axios";

const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:5000";
const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY ?? "hr_token";

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true, // important for cookies / sessions
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token && config.headers) {
    config.headers["Authorization"] = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem("hr_user");
      window.location.href = "/login"; // redirect on auth fail
    }
    return Promise.reject(err);
  }
);

export default api;
