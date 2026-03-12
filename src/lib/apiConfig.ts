'use client';

const LOCAL_API_BASE = '';
const loggedMessages = new Set<string>();

type LogLevel = 'info' | 'warn' | 'error';

function logOnce(key: string, level: LogLevel, message: string) {
    if (loggedMessages.has(key)) return;
    loggedMessages.add(key);

    const logger = console[level] ?? console.log;
    logger(message);
}

function normalizeApiBase(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) return trimmed;
    if (trimmed === '/') return '';
    return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
}

export function getApiBase(): string {
    const configuredBase = normalizeApiBase(process.env.NEXT_PUBLIC_API_BASE ?? '');
    const isProd = process.env.NODE_ENV === 'production';

    if (configuredBase) {
        if (isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configuredBase)) {
            logOnce(
                'prod-localhost-api-base',
                'error',
                `[API config] NEXT_PUBLIC_API_BASE points to ${configuredBase} in production. Set it to your deployed API origin or '/' for same-origin hosting.`,
            );
            throw new Error('Production API misconfiguration: NEXT_PUBLIC_API_BASE cannot point to localhost.');
        }
        return configuredBase;
    }

    if (isProd) {
        logOnce(
            'missing-prod-api-base',
            'error',
            "[API config] Missing NEXT_PUBLIC_API_BASE in production. Set it to your deployed API origin or '/' for same-origin hosting.",
        );
        throw new Error('Production API misconfiguration: missing NEXT_PUBLIC_API_BASE.');
    }

    return LOCAL_API_BASE;
}

export function buildApiUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${getApiBase()}${normalizedPath}`;
}

export function logApiHttpError(context: string, res: Response) {
    logOnce(
        `http:${context}:${res.status}`,
        res.status >= 500 ? 'error' : 'warn',
        `[API] ${context} failed with ${res.status} ${res.statusText}`,
    );
}

export function logApiError(context: string, err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const isConfigError = message.includes('Production API misconfiguration') || message.includes('NEXT_PUBLIC_API_BASE');

    logOnce(
        `err:${context}:${message}`,
        isConfigError ? 'error' : 'warn',
        `[API] ${context} failed: ${message}`,
    );
}