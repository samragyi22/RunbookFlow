import api from './client.js';

export const listRunbooks = async (params) => {
  const { data } = await api.get('/runbooks', { params });
  return { data: data.data, pagination: data.pagination };
};

export const getRunbook = async (id) => {
  const { data } = await api.get(`/runbooks/${id}`);
  return data.data;
};

export const createRunbook = async (payload) => {
  const { data } = await api.post('/runbooks', payload);
  return data.data;
};

export const updateRunbook = async (id, payload) => {
  const { data } = await api.put(`/runbooks/${id}`, payload);
  return data.data;
};

export const deleteRunbook = async (id) => {
  const { data } = await api.delete(`/runbooks/${id}`);
  return data.data;
};

export const duplicateRunbook = async (id) => {
  const { data } = await api.post(`/runbooks/${id}/duplicate`);
  return data.data;
};

// Stats endpoint is delivered separately; the client handles failures gracefully.
export const getRunbookStats = async (id) => {
  const { data } = await api.get(`/runbooks/${id}/stats`);
  return data.data;
};
