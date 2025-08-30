import 'server-only'; // <-- ensure this file cannot be imported from the client
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createHydrationHelpers } from '@trpc/react-query/rsc';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { cache } from 'react';
import { type appRouter, createCallerFactory } from 'squadhead-server/src/trpc/router';
import { auth } from '@/lib/auth';
import * as schema from '../../../api/src/db/schema';
import { makeQueryClient } from './query-client';

export const getQueryClient = cache(makeQueryClient);
// @ts-ignore
export const createCaller = createCallerFactory(async () => {
  const { env } = await getCloudflareContext({ async: true });


  return {
    orm: drizzle({
      client: postgres(env.SQUADHEAD_HYPERDRIVE.connectionString, {
        max: 5,
      }),
      logger: true,
      schema,
    }),
    auth: auth(env),
  };
});
export const { trpc: api, HydrateClient } = createHydrationHelpers<typeof appRouter>(
  createCaller,
  getQueryClient
);
