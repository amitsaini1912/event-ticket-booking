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

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

/** Accepts any parseable date string and normalises it to a UTC ISO string. */
const isoDateTime = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'must be a valid ISO date-time')
  .transform((value) => new Date(value).toISOString());

const nonNegativeMoney = z.coerce
  .number({ message: 'must be a number' })
  .finite()
  .min(0, 'must be 0 or more');

export const eventSchema = z.object({
  code: z.string().trim().min(1, 'is required').max(40),
  name: z.string().trim().min(1, 'is required').max(150),
  venue: z.string().trim().min(1, 'is required').max(150),
  category: z.enum(CATEGORIES, { message: `must be one of ${CATEGORIES.join(', ')}` }),
  dateTime: isoDateTime,
  ticketPrice: z.number({ message: 'must be a number' }).finite().min(0, 'must be 0 or more'),
  seatsAvailable: z.number({ message: 'must be a number' }).int('must be a whole number').min(0, 'must be 0 or more'),
});

export const eventUpdateSchema = eventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'at least one field must be provided');

export const eventSearchSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.enum(CATEGORIES, { message: `must be one of ${CATEGORIES.join(', ')}` }).optional(),
    from: isoDateTime.optional(),
    to: isoDateTime.optional(),
    minPrice: nonNegativeMoney.optional(),
    maxPrice: nonNegativeMoney.optional(),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from must not be after to', path: ['from'] });

export const idParamSchema = z.coerce.number().int().positive();

export type EventInput = z.infer<typeof eventSchema>;
export type EventUpdate = z.infer<typeof eventUpdateSchema>;
export type EventSearch = z.infer<typeof eventSearchSchema>;

const positiveWholeNumber = z
  .number({ message: 'must be a whole number of at least 1' })
  .int('must be a whole number of at least 1')
  .min(1, 'must be a whole number of at least 1');

export const bookingSchema = z.object({ tickets: positiveWholeNumber });
export const addSeatsSchema = z.object({ seats: positiveWholeNumber.max(100000, 'must be at most 100000') });
