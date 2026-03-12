// ============================================================
//  auth.ts — Auth.js (NextAuth v5) configuration
//  Provides Google + GitHub OAuth providers with JWT strategy.
//  Falls back gracefully when provider secrets are missing
//  (local dev with localStorage auth still works).
// ============================================================

import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import GitHub from 'next-auth/providers/github';
import type { NextAuthConfig } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from './src/lib/prisma';

const providers = [];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
    providers.push(
        Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
    );
}

if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) {
    providers.push(
        GitHub({
            clientId: process.env.AUTH_GITHUB_ID,
            clientSecret: process.env.AUTH_GITHUB_SECRET,
        }),
    );
}

export const authConfig: NextAuthConfig = {
    providers,
    // PrismaAdapter persists OAuth users & linked accounts to PostgreSQL.
    // JWT session strategy is kept so sessions remain stateless (no Session
    // rows are written — only User and Account rows are created on first sign-in).
    adapter: PrismaAdapter(prisma),
    session: { strategy: 'jwt' },
    pages: {
        signIn: '/login',
    },
    callbacks: {
        /**
         * Middleware-level auth gate.
         * Runs on every matched request (see middleware.ts matcher).
         * Returning false redirects to the signIn page.
         */
        authorized({ auth: session, request: { nextUrl, headers } }) {
            // Development-only screenshot bypass: allows Puppeteer to access
            // protected routes without a real OAuth session.
            if (process.env.NODE_ENV !== 'production' &&
                headers.get('x-screenshot-bypass') === 'wealthwise-dev') {
                return true;
            }

            const isLoggedIn = !!session?.user;
            const isProtected = nextUrl.pathname.startsWith('/dashboard')
                || nextUrl.pathname.startsWith('/intake')
                || nextUrl.pathname.startsWith('/chat');

            if (isProtected && !isLoggedIn) {
                return false; // → redirect to /login
            }

            // If user is already logged in and hits /login, send them home
            if (nextUrl.pathname.startsWith('/login') && isLoggedIn) {
                return Response.redirect(new URL('/', nextUrl));
            }

            return true;
        },

        /** Attach provider-sourced user id to the JWT */
        jwt({ token, user }) {
            if (user?.id) {
                token.id = user.id;
            }
            return token;
        },

        /** Expose id on the client session object */
        session({ session, token }) {
            if (token.id && session.user) {
                session.user.id = token.id as string;
            }
            return session;
        },

        /** Allow sign-in from all OAuth accounts */
        signIn() {
            return true;
        },
    },
};

export const {
    handlers,
    auth,
    signIn,
    signOut,
} = NextAuth(authConfig);
