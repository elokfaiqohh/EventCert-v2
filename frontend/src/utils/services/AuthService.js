import api from "../api";

// Login user
export const login = async (email, password) => {
  const response = await api.post("/auth/login", { email, password });
  return response.data; // { access_token, token_type, expires_in }
};

// Register user
export const register = async (nama, email, password, password_confirmation) => {
  const response = await api.post("/auth/register", {
    nama,
    email,
    password,
    password_confirmation,
  });
  return response.data;
};

// Logout user (cuma hapus token di frontend)
export const logout = () => {
  localStorage.removeItem("token");
};

// Ambil profil user
export const me = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};
