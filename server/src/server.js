import env from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const start = async () => {
  try {
    await connectDB();
    createApp().listen(env.port, () => console.log(`Server running on http://localhost:${env.port}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();
