export type Role = 'user' | 'admin';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/** Abstraction over "now" so time-based business rules are testable. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };
