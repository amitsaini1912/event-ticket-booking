import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(100),
  email: z.string().trim().toLowerCase().email('must be a valid email'),
  password: z.string().min(6, 'must be at least 6 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('must be a valid email'),
  password: z.string().min(1, 'is required'),
});
