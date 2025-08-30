import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as auth from './auth-schema';

export function initHyperDbConnection(connectionString: string) {
  // console.log('Initializing HyperDB connection with connection string:', connectionString);
  const sql = postgres(connectionString, {
    max: 5,
    // ssl: 'require',
    // connect_timeout: 60, // Increase timeout to 60 seconds
    // idle_timeout: 20,
    // max_lifetime: 1800,
    // transform: {
    //   undefined: null
    // }
  });

  return drizzle({
    client: sql,
    logger: true,
    schema: {
      ...auth,
    },
  });
}
