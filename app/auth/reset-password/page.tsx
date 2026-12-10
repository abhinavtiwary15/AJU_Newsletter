import { Suspense } from "react";
import ResetPasswordClient from "./ResetPasswordClient";

export const metadata = {
  title: "Reset Password | AJU Engineering & IT Portal",
  description: "Set a new password for your ARKA JAIN University account",
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-sm p-6 text-center text-[#44474e] font-semibold text-sm">
            Loading reset form…
          </div>
        </main>
      }
    >
      <ResetPasswordClient />
    </Suspense>
  );
}
