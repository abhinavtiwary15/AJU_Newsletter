import type { Metadata } from "next";
import "@/lib/env";
import "./globals.css";
import AuthProvider from "./providers";

export const metadata: Metadata = {
  title: "AJU Newsletter",
  description: "Faculty & Student Portal — Arka Jain University",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
