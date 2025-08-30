import { config } from 'dotenv';
import { sharedAuth } from 'squadhead-shared/src/lib/auth';
import { initHyperDbConnection } from 'squadhead-shared/src/lib/db';

config({ path: '.dev.vars' });

// @ts-ignore
export const auth = sharedAuth(process.env, initHyperDbConnection(process.env.DATABASE_URL));
