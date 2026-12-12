"use client";

import { useEffect } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";

function RedirectSignedOutUser() {
  const { status } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated" && pathname && !pathname.startsWith("/auth/")) {
      const { pathname, search, hash } = window.location;
      const callback = encodeURIComponent(pathname + search + hash);
      router.replace(`/auth/signin?callbackUrl=${callback}`);
    }
  }, [status, pathname, router]);

  return null;
}

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionProvider>
      <RedirectSignedOutUser />
      {children}
    </SessionProvider>
  );
}
