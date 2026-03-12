// ============================================================
//  app/api/auth/[...nextauth]/route.ts
//  Catch-all route handler for Auth.js (NextAuth v5).
//  Handles /api/auth/signin, /api/auth/callback/*, etc.
// ============================================================

import { handlers } from '../../../../auth';

export const GET = handlers.GET;
export const POST = handlers.POST;
