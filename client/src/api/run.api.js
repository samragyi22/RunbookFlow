import api from './client.js';

export const createRun = async (runbookId) => {
  const { data } = await api.post('/runs', { runbookId });
  return data.data;
};

export const listRuns = async (params) => {
  const { data } = await api.get('/runs', { params });
  return { data: data.data, pagination: data.pagination };
};

export const getRun = async (id) => {
  const { data } = await api.get(`/runs/${id}`);
  return data.data;
};

export const updateRunStep = async (id, order, payload) => {
  const { data } = await api.patch(`/runs/${id}/steps/${order}`, payload);
  return data.data;
};

export const completeRun = async (id) => {
  const { data } = await api.patch(`/runs/${id}/complete`);
  return data.data;
};

export const abortRun = async (id) => {
  const { data } = await api.patch(`/runs/${id}/abort`);
  return data.data;
};
