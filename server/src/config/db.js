import mongoose from 'mongoose';
import { env } from './env.js';

const connectDB = async () => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri);
  return mongoose.connection;
};

export default connectDB;
