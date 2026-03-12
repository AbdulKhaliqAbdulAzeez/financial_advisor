// ============================================================
//  lib/prisma.ts — Global PrismaClient singleton
//
//  In development, Next.js hot-reloading creates a new module
//  context on every reload, which would otherwise spawn a new
//  PrismaClient connection on each reload and exhaust the
//  PostgreSQL connection pool.
//
//  We store one instance on `globalThis` so it persists across
//  hot-reloads. In production each serverless function has its
//  own module scope, so we always create a fresh instance.
// ============================================================

import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
        log: process.env.NODE_ENV === 'development'
            ? ['query', 'error', 'warn']
            : ['error'],
    });

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}
