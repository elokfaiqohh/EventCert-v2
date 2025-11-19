import axios from "axios";

// Base API client
const api = axios.create({
  baseURL: "http://localhost:8000/api", // sesuaikan dengan backend
});

// Menambahkan JWT token otomatis jika ada
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) { 
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
