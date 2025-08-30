import { trpcServer } from '@hono/trpc-server';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { type Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import postgres from 'postgres';
import { ALLOWED_ORIGINS } from 'squadhead-shared';
import { schema } from './db/schema';
import { type Auth, getAuth } from './lib/auth';
import { appRouter } from './trpc/router';

// This ensures c.env.DB is correctly typed

export type HonoContext = {
  orm: PostgresJsDatabase<typeof schema>;
  req: Request;
  honoCtx: Context;
  auth: Auth;
};
// Create the main Hono app
const app = new Hono<{
  Bindings: CloudflareEnv;
  Variables: {
    user: Record<string, unknown> | null;
    session: Record<string, unknown> | null;
  } & HonoContext;
}>();

// Apply CORS middleware
// CORS should be called before the route
app.use(
  '*',
  cors({
    origin: ALLOWED_ORIGINS,
    allowHeaders: ['Content-Type', 'Authorization'],
    allowMethods: ['POST', 'GET', 'OPTIONS'],
    exposeHeaders: ['Content-Length'],
    maxAge: 600,
    credentials: true,
  })
);

app.use('*', async (c, next) => {
  const auth = getAuth(c.env);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  if (!session) {
    c.set('user', null);
    c.set('session', null);
    return next();
  }

  c.set('user', session.user);
  c.set('session', session.session);
  return next();
});

// Mount the auth handler
app.on(['POST', 'GET'], '/api/auth/*', async (c) => {
  console.log('Auth handler called for', c.req.raw.url);
  const auth = getAuth(c.env);
  // const data =  await auth.api.getSession({ headers: c.req.raw.headers });
  // console.log("Session data:", data);
  return auth.handler(c.req.raw);
});

// Mount the tRPC router
app.use('/api/trpc/*', async (c, next) => {
  const auth = getAuth(c.env);
  const middleware = trpcServer({
    router: appRouter,
    endpoint: '/api/trpc',
    onError({ error }) {
      console.error(error);
    },
    createContext: (opts) => ({
      ...opts,
      honoCtx: c,
      orm: drizzle({
        client: postgres(c.env.SQUADHEAD_HYPERDRIVE.connectionString, {
          max: 5,
          // ssl: 'require',
        }),
        logger: true,
        schema,
      }),
      auth: auth,
    }),
  });
  return await middleware(c, next);
});

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.get('/env-check', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: c.env,
    processEnv: process.env,
  });
});

// // Session info endpoint
// app.get("/session", async (c) => {
//     const session = c.get("session");
//     const user = c.get("user");

//     if (!user) {
//         return c.json({ authenticated: false }, 401);
//     }

//     return c.json({
//         authenticated: true,
//         user,
//         session,
//     });
// });

// Export the app as default for Cloudflare Workers ES Module format
export default app;
