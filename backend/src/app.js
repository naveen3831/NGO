import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import memberRoutes from './routes/memberRoutes.js';
import { notFound, errorHandler } from './middlewares/errorMiddleware.js';
import {
  cookieMiddleware,
  securityHeaders,
  sanitizeInput,
  apiRateLimiter,
  noStoreSensitive,
  createCsrfOriginGuard,
} from './middlewares/securityMiddleware.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Allowed Origins for CORS (strictly allowlisted for credentialed HttpOnly cookies)
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  process.env.CLIENT_URL,
].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: Origin not permitted'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};

// Security & Parsing Middlewares
app.use(securityHeaders);
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(cookieMiddleware);
app.use(createCsrfOriginGuard(allowedOrigins));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));
app.use(sanitizeInput);
app.use('/api', apiRateLimiter);
app.use('/api/v1/auth', noStoreSensitive);
app.use('/api/v1/admin', noStoreSensitive);
app.use('/api/v1/member', noStoreSensitive);
app.use('/api/auth', noStoreSensitive);
app.use('/api/admin', noStoreSensitive);
app.use('/api/member', noStoreSensitive);

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    organization: 'Godhavari Nadhi Paryavarana Parishubratha',
    version: '1.0.0',
    timestamp: new Date(),
  });
});

// Dual mounts: support both /api and /api/v1 for 100% frontend compatibility
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/member', memberRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/member', memberRoutes);

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

export default app;
