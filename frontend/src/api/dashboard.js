import api from './client';

export const getPatientDashboard = async (patientId = null) => {
  const params = patientId ? { patient_id: patientId } : {};
  const response = await api.get('/patient/dashboard', { params });
  return response.data;
};
