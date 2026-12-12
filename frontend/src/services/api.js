
import axios from "axios";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Normal user API
const api = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json"
    },
    timeout: 15000
});

// User token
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

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        }

        return Promise.reject(error);
    }
);

// Separate admin API
const adminApi = axios.create({
    baseURL: API_URL,
    headers: {
        "Content-Type": "application/json"
    },
    timeout: 15000
});

// Admin token — never uses the normal user token
adminApi.interceptors.request.use(
    (config) => {
        const adminToken = localStorage.getItem("adminToken");

        if (adminToken) {
            config.headers.Authorization = `Bearer ${adminToken}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Existing user APIs
export const authAPI = {
    register: (data) => api.post("/auth/register", data),
    login: (data) => api.post("/auth/login", data)
};

export const teamAPI = {
    getAll: () => api.get("/teams"),
    getById: (id) => api.get(`/teams/${id}`)
};

export const subscriptionAPI = {
    subscribe: (teamId, data) =>
        api.post(`/subscriptions/${teamId}`, data),
    unsubscribe: (teamId) =>
        api.delete(`/subscriptions/${teamId}`)
};

export const notificationAPI = {
    getAll: () => api.get("/notifications"),
    markAllRead: () => api.patch("/notifications/read-all"),
    getUnreadCount: () => api.get("/notifications/unread-count")
};

// Admin APIs
export const adminAPI = {
    login: (data) => adminApi.post("/admin/login", data),
    updateTeam: (teamId, data) =>
        adminApi.patch(`/admin/${teamId}`, data)
};

export const matchAPI = {
    getCurrent: () => api.get("/matches/current")
};

export default api;
