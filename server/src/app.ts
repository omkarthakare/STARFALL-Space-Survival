import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { supabaseAdmin } from './config/supabase.js';
import type { TokenVerifier } from './middleware/auth.js';
import { errorHandler, HttpError } from './middleware/errorHandler.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import { buildApiRouter } from './routes/index.js';
import { SupabaseDataStore, type StarfallDataStore } from './services/dataStore.js';

export interface AppOptions {
  dataStore?: StarfallDataStore;
  tokenVerifier?: TokenVerifier;
  disableRateLimit?: boolean;
}

export function createApp(options: AppOptions = {}) {
  const app = express();

  const allowedOrigins = env.FRONTEND_URL.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || env.NODE_ENV !== 'production') {
          callback(null, true);
        } else {
          callback(new HttpError(403, 'CORS origin denied'));
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  // Lightweight request logging
  app.use((req, _res, next) => {
    if (env.NODE_ENV !== 'test') {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    }
    next();
  });

  if (!options.disableRateLimit) {
    app.use('/api', generalApiLimiter);
  }

  const supabaseStore = supabaseAdmin ? new SupabaseDataStore(supabaseAdmin) : null;
  const getStore = (): StarfallDataStore => {
    if (options.dataStore) return options.dataStore;
    if (supabaseStore) return supabaseStore;
    throw new HttpError(
      503,
      'Database not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server.'
    );
  };

  app.use('/api', buildApiRouter(getStore, options.tokenVerifier));

  app.use((_req, _res, next) => {
    next(new HttpError(404, 'Route not found'));
  });

  app.use(errorHandler);

  return app;
}
