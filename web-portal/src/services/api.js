import axios from 'axios';

const api = axios.create({
  // Use relative base URL so CRA proxy (package.json "proxy") is applied in dev
  baseURL: process.env.REACT_APP_API_URL || '',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Let AuthContext refresh logic handle token lifecycle; avoid instant redirect
      // If a request fails due to 401, just propagate the error
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/api/auth/login', credentials),
  register: (userData) => api.post('/api/auth/register', userData),
  getProfile: () => api.get('/api/auth/profile'),
  updateProfile: (profileData) => api.put('/api/auth/profile', profileData),
  changePassword: (passwordData) => api.put('/api/auth/change-password', passwordData),
  refreshToken: () => api.post('/api/auth/refresh'),
  logout: () => api.post('/api/auth/logout'),
};

// Tasks API
export const tasksAPI = {
  getMyTasks: (params) => api.get('/api/tasks/my-tasks', { params }),
  getTeamTasks: (params) => api.get('/api/tasks/team-tasks', { params }),
  getTask: (taskId) => api.get(`/api/tasks/${taskId}`),
  createTask: (taskData) => api.post('/api/tasks', taskData),
  updateTask: (taskId, taskData) => api.put(`/api/tasks/${taskId}`, taskData),
  reviewTask: (taskId, reviewData) => api.put(`/api/tasks/${taskId}/review`, reviewData),
  deleteTask: (taskId) => api.delete(`/api/tasks/${taskId}`),
  getTaskStats: () => api.get('/api/tasks/stats/overview'),
};

// Scores API
export const scoresAPI = {
  getMyScore: () => api.get('/api/scores/my-score'),
  getTeamScores: (params) => api.get('/api/scores/team-scores', { params }),
  getWorkerScore: (workerId) => api.get(`/api/scores/worker/${workerId}`),
  updateMetrics: (workerId, metricsData) => api.put(`/api/scores/worker/${workerId}/metrics`, metricsData),
  getScoreHistory: (workerId, params) => api.get(`/api/scores/worker/${workerId}/history`, { params }),
  getTeamStats: () => api.get('/api/scores/team-stats'),
  adjustScore: (workerId, adjustmentData) => api.put(`/api/scores/worker/${workerId}/adjust`, adjustmentData),
};

// Benefits API
export const benefitsAPI = {
  getMyBenefits: () => api.get('/api/benefits/my-benefits'),
  getTeamBenefits: (params) => api.get('/api/benefits/team-benefits', { params }),
  checkEligibility: (benefitType) => api.get(`/api/benefits/check-eligibility/${benefitType}`),
  applyForBenefit: (benefitType) => api.post(`/api/benefits/apply/${benefitType}`),
  approveBenefit: (benefitId, approvalData) => api.put(`/api/benefits/${benefitId}/approve`, approvalData),
  rejectBenefit: (benefitId, rejectionData) => api.put(`/api/benefits/${benefitId}/reject`, rejectionData),
  getBenefitStats: () => api.get('/api/benefits/stats/overview'),
  updateRequirements: (benefitType, requirements) => api.put(`/api/benefits/requirements/${benefitType}`, requirements),
};

// Users API
export const usersAPI = {
  getTeamMembers: (params) => api.get('/api/users/team-members', { params }),
  getUser: (userId) => api.get(`/api/users/${userId}`),
  updateUser: (userId, userData) => api.put(`/api/users/${userId}`, userData),
  deactivateUser: (userId) => api.put(`/api/users/${userId}/deactivate`),
  reactivateUser: (userId) => api.put(`/api/users/${userId}/reactivate`),
  getUserStats: () => api.get('/api/users/stats/overview'),
  createTeamLeader: (data) => api.post('/api/users/create-team-leader', data),
  createGigWorker: (data) => api.post('/api/users/create-gig-worker', data),
};

// Admin API
export const adminAPI = {
  getDashboard: () => api.get('/api/admin/dashboard'),
  getTeams: (params) => api.get('/api/admin/teams', { params }),
  createTeam: (teamData) => api.post('/api/admin/teams', teamData),
  updateTeam: (teamId, teamData) => api.put(`/api/admin/teams/${teamId}`, teamData),
  getAllUsers: (params) => api.get('/api/admin/users', { params }),
  getConfig: () => api.get('/api/admin/config'),
  updateConfig: (configData) => api.put('/api/admin/config', configData),
  getReport: (type, params) => api.get(`/api/admin/reports/${type}`, { params }),
  exportData: (type, params) => api.get(`/api/admin/export/${type}`, { params, responseType: 'blob' }),
};

export default api;
