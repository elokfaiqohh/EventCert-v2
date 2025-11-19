import axios from "axios";

// Ambil token JWT dari localStorage (atau context/global state jika ada)
const getAuthHeader = () => {
  const token = localStorage.getItem("token");
  return { Authorization: `Bearer ${token}` };
};

const EventService = {
  getEvents: async () => {
    try {
      const res = await axios.get("/api/events", {
        headers: getAuthHeader(),
      });
      return res.data;
    } catch (err) {
      console.error("Failed to fetch events:", err);
      return [];
    }
  },
};

export default EventService;
