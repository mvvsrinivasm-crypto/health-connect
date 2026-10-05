/**
 * Health API calls.
 */

import api from './client';

export const getHealthStatus = () => api.get('/health');
