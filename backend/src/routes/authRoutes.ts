import { Router } from 'express';
import type { AuthService } from '../services/AuthService';
import { validate } from '../validation/validate';
import { loginSchema, registerSchema } from '../validation/schemas';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const { name, email, password } = validate(registerSchema, req.body);
    res.status(201).json(await auth.register(name, email, password));
  });

  router.post('/login', async (req, res) => {
    const { email, password } = validate(loginSchema, req.body);
    res.json(await auth.login(email, password));
  });

  return router;
}
