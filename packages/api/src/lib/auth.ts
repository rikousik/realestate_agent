import { sharedAuth } from 'squadhead-shared/src/lib/auth';
import { initHyperDbConnection } from 'squadhead-shared/src/lib/db';

// Cache for auth instances to avoid recreating them

export function getAuth(env: CloudflareEnv) {
  const database = initHyperDbConnection(env.SQUADHEAD_HYPERDRIVE.connectionString);
  const auth = sharedAuth(env, database);
  return auth;
}

export type Auth = ReturnType<typeof getAuth>;
// Export auth-related types
export type { Session, User } from 'better-auth';
