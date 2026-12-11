import path from 'path';

const DEV_SECRET = 'dev-only-secret-change-me';

/** Reads runtime configuration from the environment with safe local defaults. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env) {
  if (env.NODE_ENV === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production');
  }
  return {
    port: Number(env.PORT ?? 4000),
    jwtSecret: env.JWT_SECRET ?? DEV_SECRET,
    databasePath: env.DATABASE_PATH ?? path.join(__dirname, '..', 'data', 'ticketly.db'),
    corsOrigin: env.CORS_ORIGIN,
  };
}
