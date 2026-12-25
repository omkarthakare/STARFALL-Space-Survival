import type { NextFunction, Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

export type TokenVerifier = (token: string) => Promise<{ id: string; email?: string } | null>;

const defaultVerifier: TokenVerifier = async (token: string) => {
  if (!supabaseAdmin) return null;
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email };
};

export function createAuthMiddleware(verifier: TokenVerifier = defaultVerifier) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Unauthorized: Missing bearer token' });
      return;
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      res.status(401).json({ error: 'Unauthorized: Empty token' });
      return;
    }

    try {
      const user = await verifier(token);
      if (!user) {
        res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
        return;
      }
      req.userId = user.id;
      req.userEmail = user.email;
      next();
    } catch {
      res.status(401).json({ error: 'Unauthorized: Token verification failed' });
    }
  };
}
