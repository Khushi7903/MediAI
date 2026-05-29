import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth
export const authApi = {
  login: (data) => api.post('/api/auth/login', data),
  signup: (data) => api.post('/api/auth/signup', data),
  googleAuth: (credential) => api.post('/api/auth/google', { credential }),
}

// Users
export const usersApi = {
  getMe: () => api.get('/api/users/me'),
  updateMe: (data) => api.put('/api/users/me', data),
  getDoctors: (params) =>
    api.get('/api/users/doctors', { params }),
  getUser: (id) => api.get(`/api/users/${id}`),
}

// Articles
export const articlesApi = {
  list: (params) => api.get('/api/articles/', { params }),
  get: (id) => api.get(`/api/articles/${id}`),
  create: (data) => api.post('/api/articles/', data),
  update: (id, data) => api.put(`/api/articles/${id}`, data),
  delete: (id) => api.delete(`/api/articles/${id}`),
  myArticles: () => api.get('/api/articles/my/articles'),
}

// AI
export const aiApi = {
  chat: (message, history) => api.post('/api/ai/chat', { message, history }),
  checkSymptoms: (symptoms) => api.post('/api/ai/symptoms', { symptoms }),
  healthTips: () => api.get('/api/ai/health-tips'),
}

// Appointments
export const appointmentsApi = {
  book: (data) => api.post('/api/appointments/', data),
  myAppointments: () => api.get('/api/appointments/my'),
  update: (id, data) => api.put(`/api/appointments/${id}`, data),
  getBookedSlots: (doctorId, date) =>
    api.get(`/api/appointments/doctor/${doctorId}/slots`, { params: { date } }),
  createPaymentOrder: (id) => api.post(`/api/appointments/${id}/payment-order`),
  markPaid: (id) => api.post(`/api/appointments/${id}/mark-paid`),
}

// Prescriptions
export const prescriptionsApi = {
  create: (data) => api.post('/api/prescriptions/', data),
  update: (id, data) => api.put(`/api/prescriptions/${id}`, data),
  myPrescriptions: () => api.get('/api/prescriptions/my'),
  getByAppointment: (appointmentId) => api.get(`/api/prescriptions/appointment/${appointmentId}`),
}

// Availability
export const availabilityApi = {
  getMyAvailability: () => api.get('/api/availability/me'),
  setMyAvailability: (data) => api.put('/api/availability/me', data),
  getDoctorAvailability: (doctorId) => api.get(`/api/availability/doctor/${doctorId}`),
  getAvailableSlots: (doctorId, date) => api.get(`/api/availability/doctor/${doctorId}/date/${date}`),
}

// Reviews
export const reviewsApi = {
  create: (data) => api.post('/api/reviews/', data),
  getDoctorReviews: (doctorId) => api.get(`/api/reviews/doctor/${doctorId}`),
  getDoctorSummary: (doctorId) => api.get(`/api/reviews/doctor/${doctorId}/summary`),
  getBulkSummaries: (doctorIds) => api.get('/api/reviews/bulk-summaries', { params: { doctor_ids: doctorIds.join(',') } }),
  myReviews: () => api.get('/api/reviews/my'),
  delete: (id) => api.delete(`/api/reviews/${id}`),
}

// Health Metrics
export const healthMetricsApi = {
  log: (data) => api.post('/api/health-metrics/', data),
  getAll: (metric_type) => api.get('/api/health-metrics/', { params: metric_type ? { metric_type } : {} }),
  delete: (id) => api.delete(`/api/health-metrics/${id}`),
}

// Chat
export const chatApi = {
  getHistory: (appointmentId) => api.get(`/api/chat/${appointmentId}/history`),
  wsUrl: (appointmentId) => {
    const token = localStorage.getItem('access_token')
    const base = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace('http', 'ws')
    return `${base}/api/chat/${appointmentId}/ws?token=${token}`
  },
}

export default api
