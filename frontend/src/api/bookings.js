/**
 * Bookings & Digital Token API module.
 */

import api from './client';

export const getMyToken = () => api.get('/bookings/my-token');
export const cancelBooking = (id) => api.post(`/bookings/${id}/cancel`);
