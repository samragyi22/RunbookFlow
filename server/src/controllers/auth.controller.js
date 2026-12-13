import asyncHandler from '../utils/asyncHandler.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const data = await authService.register({ name, email, password });
  res.status(201).json({ success: true, data });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const data = await authService.login({ email, password });
  res.status(200).json({ success: true, data });
});

export const me = asyncHandler(async (req, res) => {
  const data = await authService.getCurrentUser(req.user._id);
  res.status(200).json({ success: true, data });
});
