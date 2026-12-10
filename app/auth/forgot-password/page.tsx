import { Suspense } from "react";
import ForgotPasswordClient from "./ForgotPasswordClient";

export const metadata = {
  title: "Forgot Password | AJU Engineering & IT Portal",
  description: "Reset your ARKA JAIN University account password",
};

export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-sm p-6 text-center text-[#44474e] font-semibold text-sm">
            Loading recovery…
          </div>
        </main>
      }
    >
      <ForgotPasswordClient />
    </Suspense>
  );
}
