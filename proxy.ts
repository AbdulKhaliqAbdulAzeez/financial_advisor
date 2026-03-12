// ============================================================
//  proxy.ts — Auth.js edge proxy
//  Protects /dashboard, /intake, /chat routes.
//  Unauthenticated visitors are seamlessly redirected to /login.
//  The actual auth check lives in auth.ts → callbacks.authorized
// ============================================================

export { auth as proxy } from './auth';

export const config = {
    matcher: [
        '/dashboard/:path*',
        '/intake/:path*',
        '/chat/:path*',
        '/account/:path*',
        '/edit-profile/:path*',
        '/login',
    ],
};
