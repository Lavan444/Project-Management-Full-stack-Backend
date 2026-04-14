require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const logger = require('./src/config/logger');
const setupSockets = require('./src/sockets');
const { PORT, FRONTEND_URL } = require('./src/config/env');

// Create HTTP server
const server = http.createServer(app);

// Attach Socket.io
const io = new Server(server, {
  cors: {
    origin: [FRONTEND_URL, 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:3001'],
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Make io accessible in controllers via app.get('io')
app.set('io', io);

// Setup socket handlers
setupSockets(io);

// Connect to MongoDB then start listening
const start = async () => {
  await connectDB();
  server.listen(PORT, () => {
    logger.info(`
╔════════════════════════════════════════════╗
║    🚀 ProFlow API Server Started           ║
║    Port    : ${PORT}                           ║
║    Env     : ${process.env.NODE_ENV || 'development'}                  ║
║    Docs    : http://localhost:${PORT}/api/docs  ║
║    Health  : http://localhost:${PORT}/api/health║
╚════════════════════════════════════════════╝
    `);
  });
};

start().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Rejection:', err);
  server.close(() => process.exit(1));
});
