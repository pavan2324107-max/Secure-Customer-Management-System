import api from './api';

export const healthApi = {
  check: () => api.get('/health'),
};

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateMe: (payload) => api.patch('/auth/me', payload),
  changePassword: (payload) => api.patch('/auth/change-password', payload),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, newPassword) => api.post('/auth/reset-password', { token, newPassword }),
};

export const customerApi = {
  list: (params) => api.get('/customers', { params }),
  get: (id) => api.get(`/customers/${id}`),
  create: (payload) => api.post('/customers', payload),
  update: (id, payload) => api.put(`/customers/${id}`, payload),
  remove: (id, permanent = false) =>
    api.delete(`/customers/${id}`, { params: permanent ? { permanent: true } : {} }),
  uploadPhoto: (id, file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return api.post(`/customers/${id}/photo`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  photoUrl: (id) => `${api.defaults.baseURL}/customers/${id}/photo`,
  photoBlob: (id) => api.get(`/customers/${id}/photo`, { responseType: 'blob' }),
  importCsv: (file, assignedTo = '') => {
    const fd = new FormData();
    fd.append('file', file);
    if (assignedTo) fd.append('assignedTo', assignedTo);
    return api.post('/customers/import', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  exportCsv: (params) => api.get('/customers/export', { params, responseType: 'blob' }),
  importLogs: (params) => api.get('/customers/import-logs', { params }),
};

export const noteApi = {
  list: (customerId, params) => api.get(`/customers/${customerId}/notes`, { params }),
  create: (customerId, payload) => api.post(`/customers/${customerId}/notes`, payload),
};

export const followUpApi = {
  list: (params) => api.get('/follow-ups', { params }),
  createForCustomer: (customerId, payload) =>
    api.post(`/customers/${customerId}/follow-ups`, payload),
  update: (id, payload) => api.patch(`/follow-ups/${id}`, payload),
};

export const reportApi = {
  summary: () => api.get('/reports/summary'),
  customers: (months = 6) => api.get('/reports/customers', { params: { months } }),
  staffPerformance: (role = '') =>
    api.get('/reports/staff-performance', { params: role ? { role } : {} }),
};

export const userApi = {
  list: (params) => api.get('/users', { params }),
  updateRole: (id, payload) => api.patch(`/users/${id}/role`, payload),
  updateStatus: (id, isActive, approvalStatus) =>
    api.patch(`/users/${id}/status`, approvalStatus ? { isActive, approvalStatus } : { isActive }),
  resetPassword: (id, newPassword) => api.patch(`/users/${id}/reset-password`, { newPassword }),
};

export const activityApi = {
  list: (params) => api.get('/activity-logs', { params }),
};

export const notificationApi = {
  sendReminder: (followUpId) => api.post('/notifications/follow-up-reminder', { followUpId }),
  testEmail: () => api.post('/notifications/test'),
};

export const settingsApi = {
  get: () => api.get('/settings'),
  update: (payload) => api.patch('/settings', payload),
};
