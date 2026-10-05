import api from './client';

export const getNutritionRecommendations = async () => {
  const response = await api.get('/nutrition/recommendations');
  return response.data;
};

export const getFoodDatabase = async () => {
  const response = await api.get('/nutrition/foods');
  return response.data;
};
