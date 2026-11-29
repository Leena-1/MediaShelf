import axios from 'axios';

/**
 * Determine the backend API baseURL dynamically from environment variables.
 * Handles both formats:
 * - Base origin: 'https://mediashelf-lilw.onrender.com' -> 'https://mediashelf-lilw.onrender.com/api'
 * - Direct API path: 'https://mediashelf-lilw.onrender.com/api' -> 'https://mediashelf-lilw.onrender.com/api'
 * - Fallback for local Vite dev proxy: '/api'
 */
export const getBaseURL = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl || envUrl.trim() === '') {
    return '/api';
  }
  const cleanUrl = envUrl.trim().replace(/\/+$/, '');
  return cleanUrl.endsWith('/api') ? cleanUrl : `${cleanUrl}/api`;
};

/**
 * Get the backend root origin without trailing '/api'
 * Useful for resolving static file assets such as /uploads/...
 */
export const getBackendUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl || envUrl.trim() === '') {
    return '';
  }
  return envUrl.trim().replace(/\/api\/?$/, '').replace(/\/+$/, '');
};

/**
 * Helper to construct an absolute URL for poster images.
 * If the poster is an external link (http/https/data) it returns it directly.
 * If it is an uploaded relative path (/uploads/...), it prefixes the backend origin.
 */
export const getPosterUrl = (poster) => {
  if (!poster) return '';
  if (poster.startsWith('http://') || poster.startsWith('https://') || poster.startsWith('data:')) {
    return poster;
  }
  const backendUrl = getBackendUrl();
  return backendUrl ? `${backendUrl}${poster.startsWith('/') ? '' : '/'}${poster}` : poster;
};

// Safe localStorage token accessor
export const getStoredToken = () => {
  try {
    return typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  } catch (err) {
    return null;
  }
};

const api = axios.create({
  baseURL: getBaseURL(),
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor: Attach JWT Token automatically if it exists in local storage
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Clean up token on 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      try {
        localStorage.removeItem('token');
      } catch {
        // Ignore storage access errors
      }
    }
    return Promise.reject(error);
  }
);

// --- Auth APIs ---
export const registerUser = (data) => api.post('/auth/register', data);
export const loginUser = (data) => api.post('/auth/login', data);
export const verifyEmail = (token) => api.get(`/auth/verify-email/${token}`);
export const resendVerification = (email) => api.post('/auth/resend-verification', { email });
export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });
export const resetPassword = (token, password) => api.post(`/auth/reset-password/${token}`, { password });
export const getMe = () => api.get('/auth/me');
export const getProfile = () => api.get('/auth/profile');
export const logoutUser = () => api.post('/auth/logout');

// --- Item APIs ---
export const getItems = (params) => api.get('/items', { params });
export const getItemById = (id) => api.get(`/items/${id}`);
export const createItem = (data) => api.post('/items', data);
export const updateItem = (id, data) => api.put(`/items/${id}`, data);
export const toggleFavorite = (id, favorite) => api.patch(`/items/${id}/favorite`, { favorite });
export const getFavorites = () => api.get('/favorites');
export const deleteItem = (id) => api.delete(`/items/${id}`);
export const restoreItem = (id) => api.post(`/items/${id}/restore`);
export const getStats = () => api.get('/items/stats');
export const getDashboard = () => api.get('/dashboard');
export const importItems = (data) => api.post('/items/import', data);
export const uploadPoster = (formData) => api.post('/upload', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});

// --- Review APIs ---
export const addItemReview = (itemId, rating, comment) => api.post(`/items/${itemId}/reviews`, { rating, comment });
export const getItemReviews = (itemId) => api.get(`/items/${itemId}/reviews`);

// --- Collection APIs ---
export const getCollections = () => api.get('/collections');
export const createCollection = (data) => api.post('/collections', data);
export const deleteCollection = (id) => api.delete(`/collections/${id}`);
export const addToCollection = (collectionId, itemId) => api.post(`/collections/${collectionId}/add`, { itemId });
export const removeFromCollection = (collectionId, itemId) => api.post(`/collections/${collectionId}/remove`, { itemId });

// --- Activity Log APIs ---
export const getActivityLogs = () => api.get('/activity');
export const clearActivityLogs = () => api.delete('/activity');

export default api;
