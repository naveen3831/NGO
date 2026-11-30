import dotenv from 'dotenv';
import http from 'http';
import app from './app.js';
import connectDB from './config/db.js';
import { seedDatabase } from './utils/seeder.js';
import { initSocket } from './utils/socket.js';

// Load environment variables
dotenv.config();

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.CLIENT_URL,
].filter(Boolean);

// Connect to MongoDB & Seed Initial Data
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;
    const httpServer = http.createServer(app);
    initSocket(httpServer, allowedOrigins);

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      console.log(`Organization: Godhavari Nadhi Paryavarana Parishubratha`);
      console.log(`API Base URL: http://localhost:${PORT}/api/v1`);
      console.log(`WebSocket Server: Active (Socket.IO)`);
    });

    await seedDatabase();
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
