import api from '../utils/api';

// Authentication API calls
export const authAPI = {
  // Student authentication
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
  
  // Admin authentication
  adminLogin: (credentials) => api.post('/auth/admin/login', credentials),
  
  // Password management
  changePassword: (passwords) => api.put('/auth/change-password', passwords),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
};

// Items API calls
export const itemsAPI = {
  // Public item operations
  getItems: (params) => api.get('/items', { params }),
  getItem: (id) => api.get(`/items/${id}`),
  searchItems: (query, params) => api.get('/items/search', { params: { q: query, ...params } }),
  getCategories: () => api.get('/items/categories'),
  
  // Protected item operations (require authentication)
  createItem: (itemData) => api.post('/items', itemData),
  updateItem: (id, itemData) => api.put(`/items/${id}`, itemData),
  deleteItem: (id) => api.delete(`/items/${id}`),
  getMyItems: () => api.get('/items/my-items/list'),
  uploadImages: (id, formData) => api.post(`/items/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
};

// Cart API calls
export const cartAPI = {
  getCart: () => api.get('/cart'),
  addToCart: (itemId, quantity = 1) => api.post('/cart/add', { itemId, quantity }),
  updateCartItem: (itemId, quantity) => api.put('/cart/update', { itemId, quantity }),
  removeFromCart: (itemId) => api.delete(`/cart/remove/${itemId}`),
  clearCart: () => api.delete('/cart/clear'),
};

// Orders API calls
export const ordersAPI = {
  // Student order operations
  createOrder: (orderData) => api.post('/orders', orderData),
  getOrders: () => api.get('/orders'),
  getOrder: (id) => api.get(`/orders/${id}`),
  cancelOrder: (id) => api.put(`/orders/${id}/cancel`),
  
  // Shipping addresses
  getShippingAddresses: () => api.get('/orders/addresses/list'),
  createShippingAddress: (addressData) => api.post('/orders/addresses', addressData),
  updateShippingAddress: (id, addressData) => api.put(`/orders/shipping-addresses/${id}`, addressData),
  deleteShippingAddress: (id) => api.delete(`/orders/shipping-addresses/${id}`),
};

// Admin API calls
export const adminAPI = {
  // Dashboard
  getDashboardStats: () => api.get('/admin/dashboard'),
  
  // Student management
  getStudents: (params) => api.get('/admin/students', { params }),
  getStudent: (id) => api.get(`/admin/students/${id}`),
  updateStudent: (id, studentData) => api.put(`/admin/students/${id}`, studentData),
  deleteStudent: (id) => api.delete(`/admin/students/${id}`),
  
  // Item management
  getAllItems: (params) => api.get('/admin/items', { params }),
  updateItemStatus: (id, status) => api.put(`/admin/items/${id}/status`, { status }),
  deleteItemAdmin: (id) => api.delete(`/admin/items/${id}`),
  
  // Order management
  getAllOrders: (params) => api.get('/admin/orders', { params }),
  getOrderAdmin: (id) => api.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, status) => api.put(`/admin/orders/${id}/status`, { status }),
  
  // Category management
  createCategory: (categoryData) => api.post('/admin/categories', categoryData),
  updateCategory: (id, categoryData) => api.put(`/admin/categories/${id}`, categoryData),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  
  // Analytics
  getOrderAnalytics: (params) => api.get('/admin/analytics/orders', { params }),
  getItemAnalytics: (params) => api.get('/admin/analytics/items', { params }),
  getUserAnalytics: (params) => api.get('/admin/analytics/users', { params }),
};

// File upload API
export const uploadAPI = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  deleteImage: (imageUrl) => api.delete('/upload/image', { data: { imageUrl } }),
};
