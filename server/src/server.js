import app from './app.js';
import connectDB from './config/db.js';
import { env } from './config/env.js';

const start = async () => {
  try {
    await connectDB();
    console.log('MongoDB connection established');
    app.listen(env.port, () => {
      console.log(`RunbookFlow API listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

process.on('unhandledRejection', (reason) => {
  console.error(`Unhandled rejection: ${reason}`);
});

start();
