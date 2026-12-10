import { Suspense } from "react";
import SignInClient from "./SignInClient";

export const metadata = {
  title: "Sign In | AJU Engineering & IT Portal",
  description: "Sign in to the ARKA JAIN University Engineering & IT Portal",
};

export default function SignInPage() {
  const devLoginConfig =
    process.env.NODE_ENV === "development" && process.env.DEV_AUTO_LOGIN_EMAIL
      ? {
          email: process.env.DEV_AUTO_LOGIN_EMAIL,
          role: process.env.DEV_AUTO_LOGIN_ROLE || "STUDENT",
        }
      : null;

  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-sm p-6 text-center text-[#44474e] font-semibold text-sm">
            Loading portal...
          </div>
        </main>
      }
    >
      <SignInClient devLoginConfig={devLoginConfig} />
    </Suspense>
  );
}
