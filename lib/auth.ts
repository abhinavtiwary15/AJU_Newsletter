import { NextAuthOptions, Session } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { checkSignInLimit, getClientIp } from "@/lib/ratelimit";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    id: "credentials",
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials, req) {
      if (!credentials?.email || !credentials?.password) {
        throw new Error("Invalid email or password");
      }

      const normalizedEmail = credentials.email.trim().toLowerCase();
      const emailParts = normalizedEmail.split("@");

      // Defense-in-depth: strict domain check
      if (
        emailParts.length !== 2 ||
        emailParts[1] !== "arkajainuniversity.ac.in" ||
        !emailParts[0]
      ) {
        throw new Error("Invalid email or password");
      }

      // Rate limit check: 10 per 15 minutes per IP and per email
      const clientIp = getClientIp(req);
      const rateCheck = await checkSignInLimit(clientIp, normalizedEmail);
      if (!rateCheck.allowed) {
        throw new Error(
          rateCheck.message ||
            "Too many sign-in attempts. Please try again in 15 minutes."
        );
      }

      const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      // Timing attack defense: run bcrypt.compare against dummy hash when user is not found or has no password
      const DUMMY_HASH =
        "$2b$12$mq5.UqJRmEbh3030ORTp7eVsLeMrJ5/KT4MciAE5SuHIBZnF0z2y.";
      const hashToCompare = user?.password || DUMMY_HASH;
      const isValid = await bcrypt.compare(credentials.password, hashToCompare);

      if (!user || !user.password || !isValid) {
        throw new Error("Invalid email or password");
      }

      if (!user.emailVerified) {
        throw new Error("Please verify your email before signing in.");
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
        designation: user.designation,
        passwordChangedAt: user.passwordChangedAt?.getTime() ?? null,
      };
    },
  }),
];

// Development-only dev-login provider
if (
  process.env.NODE_ENV === "development" &&
  process.env.DEV_AUTO_LOGIN_EMAIL
) {
  providers.push(
    CredentialsProvider({
      id: "dev-login",
      name: "Dev Login",
      credentials: {},
      async authorize() {
        if (process.env.NODE_ENV === "production") {
          throw new Error("Dev login is disabled in production.");
        }

        const devEmail = process.env.DEV_AUTO_LOGIN_EMAIL?.trim().toLowerCase();
        if (!devEmail) {
          throw new Error("DEV_AUTO_LOGIN_EMAIL is not configured.");
        }

        const rawRole = (
          process.env.DEV_AUTO_LOGIN_ROLE || "STUDENT"
        ).toUpperCase();
        const devRole: Role =
          rawRole === "ADMIN"
            ? Role.ADMIN
            : rawRole === "TEACHER"
            ? Role.TEACHER
            : Role.STUDENT;

        console.warn(
          `\n${"=".repeat(70)}\n⚠️  [DEV LOGIN USED] Authenticating as dev user: ${devEmail} (${devRole})\n${"=".repeat(
            70
          )}\n`
        );

        const user = await prisma.user.upsert({
          where: { email: devEmail },
          update: { role: devRole, emailVerified: new Date() },
          create: {
            email: devEmail,
            name: "Dev User",
            role: devRole,
            designation: "Developer",
            emailVerified: new Date(),
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          departmentId: user.departmentId,
          designation: user.designation,
          passwordChangedAt: user.passwordChangedAt?.getTime() ?? null,
        };
      },
    })
  );
}

export const authOptions: NextAuthOptions = {
  providers,

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: Role }).role ?? Role.STUDENT;
        token.departmentId = (
          user as { departmentId?: number | null }
        ).departmentId;
        token.designation = (
          user as { designation?: string | null }
        ).designation;
        token.passwordChangedAt = user.passwordChangedAt ?? null;
        return token;
      }

      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: {
            passwordChangedAt: true,
            role: true,
            departmentId: true,
            designation: true,
          },
        });

        if (!dbUser) {
          return {};
        }

        const passwordChangedAt = dbUser.passwordChangedAt?.getTime() ?? null;
        if (token.passwordChangedAt === undefined) {
          // Sessions issued before this field was added only have second-resolution iat.
          if (
            passwordChangedAt !== null &&
            (typeof token.iat !== "number" || token.iat <= Math.floor(passwordChangedAt / 1000))
          ) {
            return {};
          }
        } else if (token.passwordChangedAt !== passwordChangedAt) {
          return {};
        }

        token.passwordChangedAt = passwordChangedAt;
        token.role = dbUser.role;
        token.departmentId = dbUser.departmentId;
        token.designation = dbUser.designation;
      }

      return token;
    },

    async session({ session, token }) {
      if (!token || !token.id) {
        // NextAuth v4 treats an empty session response as signed out.
        return {} as Session;
      }

      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role ?? Role.STUDENT;
        session.user.departmentId = token.departmentId;
        session.user.designation = token.designation;
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      try {
        const target = new URL(url, baseUrl);
        if (target.origin === new URL(baseUrl).origin) {
          return target.href;
        }
      } catch {
        // invalid URL
      }
      return baseUrl;
    },
  },

  pages: {
    signIn: "/auth/signin",
  },

  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
};
