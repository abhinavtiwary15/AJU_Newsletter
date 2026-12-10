import { Suspense } from "react";
import VerifyClient from "./VerifyClient";

export const metadata = {
  title: "Verify Email | AJU Engineering & IT Portal",
  description: "Verify your ARKA JAIN University institutional email address",
};

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-sm p-6 text-center text-[#44474e] font-semibold text-sm">
            Loading verification…
          </div>
        </main>
      }
    >
      <VerifyClient />
    </Suspense>
  );
}
