import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import User from '../models/User.js';

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Authentication required');
    }

    const token = header.slice(7).trim();
    if (!token) {
      throw ApiError.unauthorized('Authentication required');
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user) {
      throw ApiError.unauthorized('The user for this token no longer exists');
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

export default protect;
