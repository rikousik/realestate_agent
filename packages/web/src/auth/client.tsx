import { emailOTPClient, inferAdditionalFields } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import { API_BASE_URL } from 'squadhead-shared';
import type { SharedAuth } from 'squadhead-shared/src/lib/auth';

export const authClient = createAuthClient({
  plugins: [emailOTPClient(), inferAdditionalFields<SharedAuth>()],
  baseURL: API_BASE_URL,
});
