import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import type { RequestHandler } from 'express';
import { prisma } from './db.ts';
import { env, trustedOrigins } from './env.ts';
import { ApiError } from './errors.ts';

export const auth = betterAuth({
  appName: 'Komahwa',
  // The browser reaches the API through the web origin (the Vite proxy in development).
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false,
  },
  // Who is signed in travels in a signed cookie for five minutes, so not every request has to ask the database.
  session: { cookieCache: { enabled: true, maxAge: 300 } },
});

/** Better Auth's own routes: sign-up, sign-in, sign-out, session. Mounted at /api/auth/*. */
export const authHandler = toNodeHandler(auth);

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      /** Set by requireUser. Every query in a protected route filters by it. */
      userId: string;
    }
  }
}

/** Resolves the session cookie. Without a valid session the request ends with 401. */
export const requireUser: RequestHandler = async (req, res, next) => {
  const { headers, response: session } = await auth.api.getSession({ headers: fromNodeHeaders(req.headers), returnHeaders: true });
  if (!session) throw new ApiError('UNAUTHENTICATED', 'Sign in to continue.');
  // After those five minutes the answer came from the database, and with it a fresh cookie.
  for (const cookie of headers.getSetCookie()) res.append('Set-Cookie', cookie);
  res.locals.userId = session.user.id;
  next();
};
