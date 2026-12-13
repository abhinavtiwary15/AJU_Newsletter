import { withAuth } from "next-auth/middleware";

export const proxy = withAuth({
  callbacks: {
    authorized: ({ token }) => !!token?.id,
  },
  pages: {
    signIn: "/auth/signin",
  },
});

export const config = {
  matcher: [
    /*
     * Match every path EXCEPT:
     *   - /auth/signin, /auth/signup, /auth/verify, /auth/forgot-password, /auth/reset-password
     *   - /api/auth/*
     *   - /api/register
     *   - /_next/*
     *   - static assets (favicon.ico, images)
     */
    "/((?!api/auth|api/register|auth/signin|auth/signup|auth/verify|auth/forgot-password|auth/reset-password|_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
