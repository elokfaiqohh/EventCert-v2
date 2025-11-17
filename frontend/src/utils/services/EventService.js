import api from "../api";

// Ambil semua event
export const getEvents = async () => {
  const response = await api.get("/events");
  return response.data;
};

// Buat event baru
export const createEvent = async (eventData) => {
  const response = await api.post("/events", eventData);
  return response.data;
};

// Update event
export const updateEvent = async (id, eventData) => {
  const response = await api.put(`/events/${id}`, eventData);
  return response.data;
};

// Hapus event
export const deleteEvent = async (id) => {
  const response = await api.delete(`/events/${id}`);
  return response.data;
};
