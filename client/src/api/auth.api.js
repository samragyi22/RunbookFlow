import api from './client.js';

export const loginRequest = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data.data;
};

export const registerRequest = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
};

export const meRequest = async () => {
  const { data } = await api.get('/auth/me');
  return data.data;
};
