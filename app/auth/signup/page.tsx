import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import SignUpClient from "./SignUpClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign Up | AJU Engineering & IT Portal",
  description: "Register for the ARKA JAIN University Engineering & IT Portal",
};

export default async function SignUpPage() {
  const departments = await prisma.department.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
    },
  });

  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center p-6">
          <div className="w-full max-w-md p-6 text-center text-[#44474e] font-semibold text-sm">
            Loading registration portal...
          </div>
        </main>
      }
    >
      <SignUpClient departments={departments} />
    </Suspense>
  );
}
