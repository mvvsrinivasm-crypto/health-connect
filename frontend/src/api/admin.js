import api from './client';

export const getPendingApprovals = () => api.get('/admin/approvals');
export const approveUser = (id) => api.post(`/admin/approvals/${id}/approve`);
export const rejectUser = (id) => api.post(`/admin/approvals/${id}/reject`);
export const getAllUsers = (params = {}) => api.get('/admin/users', { params });
export const toggleUserActive = (id) => api.post(`/admin/users/${id}/toggle-active`);

