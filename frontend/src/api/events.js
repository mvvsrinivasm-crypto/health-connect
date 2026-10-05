/**
 * Health Camp Events API module.
 */

import api from './client';

export const getEvents = (params) => api.get('/events', { params });
export const getEventById = (id) => api.get(`/events/${id}`);
export const createEvent = (data) => api.post('/events', data);
export const updateEvent = (id, data) => api.put(`/events/${id}`, data);
export const updateEventStatus = (id, status) => api.patch(`/events/${id}/status`, { status });
export const bookEvent = (id) => api.post(`/events/${id}/book`);
