import api from './client';

export const createHealthRecord = async (recordData) => {
  const response = await api.post('/health-records', recordData);
  return response.data;
};

export const getMyHealthRecords = async () => {
  const response = await api.get('/health-records/my-records');
  return response.data;
};

export const getEventHealthRecords = async (eventId) => {
  const response = await api.get(`/health-records/event/${eventId}`);
  return response.data;
};

export const getHealthRecordByToken = async (tokenId) => {
  const response = await api.get(`/health-records/token/${tokenId}`);
  return response.data;
};

export const getHealthRecordById = async (recordId) => {
  const response = await api.get(`/health-records/${recordId}`);
  return response.data;
};
