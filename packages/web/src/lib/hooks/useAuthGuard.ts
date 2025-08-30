import { getCloudflareContext } from '@opennextjs/cloudflare';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth as _Auth } from '../auth';

export async function useAuthGuard(redirectPath = '/') {
  const { env } = await getCloudflareContext({ async: true });
  const auth = _Auth(env);
  const session = await auth.api
    .getSession({
      headers: await headers(),
    })
    .catch(() => {
      redirect(redirectPath);
    });
  if (!session) {
    redirect(redirectPath);
  }

  return session;
}

export async function checkAuth() {
  const { env } = await getCloudflareContext({ async: true });
  const auth = _Auth(env);
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    return session;
  } catch (_error) {
    return null;
  }
}
