import axios from "axios";

const baseURL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  try {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("agriadvisor:token");
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // ignore
  }
  return config;
});

export const login = async (payload) => {
  const { data } = await api.post("/api/auth/login", payload);
  return data;
};

export const register = async (payload) => {
  const { data } = await api.post("/api/auth/register", payload);
  return data;
};

export const me = async () => {
  const { data } = await api.get("/api/auth/me");
  return data;
};

export const createFarmer = async (payload) => {
  const { data } = await api.post("/api/farmers", payload);
  return data;
};

export const generateRecommendation = async (farmerId) => {
  const { data } = await api.post("/api/recommendations/generate", { farmerId });
  return data;
};

export const getLatestRecommendation = async () => {
  const { data } = await api.get("/api/recommendations/me/latest");
  return data;
};

export const createBuyer = async (payload) => {
  const { data } = await api.post("/api/buyers", payload);
  return data;
};

export const getMyBuyer = async () => {
  const { data } = await api.get("/api/buyers/me");
  return data;
};

export const getMyLeads = async () => {
  const { data } = await api.get("/api/leads/me");
  return data;
};

export const getIncomingOffers = async () => {
  const { data } = await api.get("/api/leads/offers/incoming");
  return data;
};

export const updateOfferStatus = async (offerId, offerStatus) => {
  const { data } = await api.patch(`/api/leads/offers/${offerId}/status`, { offerStatus });
  return data;
};

export const createOffer = async (payload) => {
  const { data } = await api.post("/api/leads/offers", payload);
  return data;
};

export const getSentOffers = async () => {
  const { data } = await api.get("/api/leads/offers/sent");
  return data;
};

export const matchBuyers = async (payload) => {
  const { data } = await api.post("/api/match-buyers", payload);
  return data;
};

export const getResidueListings = async (params) => {
  const { data } = await api.get("/api/residue-listings", { params });
  return data;
};

export const createOrder = async (payload) => {
  const { data } = await api.post("/api/orders", payload);
  return data;
};

export const getMyOrders = async () => {
  const { data } = await api.get("/api/orders/me");
  return data;
};

export const getIncomingOrders = async () => {
  const { data } = await api.get("/api/orders/incoming");
  return data;
};

export const updateOrderStatus = async (orderId, status) => {
  const { data } = await api.patch(`/api/orders/${orderId}/status`, { status });
  return data;
};

export const listMeasurers = async (params) => {
  const { data } = await api.get("/api/measurers", { params });
  return data;
};

export const upsertMyMeasurerProfile = async (payload) => {
  const { data } = await api.put("/api/me", payload);
  return data;
};

export const createMeasurementRequest = async (payload) => {
  const { data } = await api.post("/api/measurement-requests", payload);
  return data;
};

export const getMyFarmerMeasurementRequests = async () => {
  const { data } = await api.get("/api/measurement-requests/me/farmer");
  return data;
};

export const getMyMeasurerMeasurementRequests = async () => {
  const { data } = await api.get("/api/measurement-requests/me/measurer");
  return data;
};

export const submitMeasurement = async (requestId, payload) => {
  const { data } = await api.patch(`/api/measurement-requests/${requestId}/measure`, payload);
  return data;
};

export const verifyMeasurement = async (requestId, accept) => {
  const { data } = await api.patch(`/api/measurement-requests/${requestId}/verify`, { accept });
  return data;
};
