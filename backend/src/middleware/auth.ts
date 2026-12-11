import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import type { AuthService } from '../services/AuthService';
import type { PublicUser } from '../types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: PublicUser;
  }
}

export const requireAuth = (auth: AuthService) => (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(AppError.unauthorized());
  try {
    req.user = auth.authenticate(token);
    next();
  } catch (err) {
    next(err);
  }
};

export const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin') return next(AppError.forbidden('Admin access required'));
  next();
};

/** The authenticated user; only call after requireAuth. */
export const currentUser = (req: Request): PublicUser => req.user!;
