// TODO validate env using t3-oss/t3-env
import { sharedAuth } from 'squadhead-shared/src/lib/auth';
import { initHyperDbConnection } from 'squadhead-shared/src/lib/db';

export const auth = (env: CloudflareEnv) =>
  sharedAuth(env, initHyperDbConnection(env.SQUADHEAD_HYPERDRIVE.connectionString));
