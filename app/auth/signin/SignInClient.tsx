"use client";

import { useState, useTransition, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

interface DevLoginConfig {
  email: string;
  role: string;
}

export default function SignInClient({
  devLoginConfig,
}: {
  devLoginConfig: DevLoginConfig | null;
}) {
  const { status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawCallbackUrl = searchParams.get("callbackUrl") || "/";
  // Enforce relative callbackUrl
  const callbackUrl =
    rawCallbackUrl.startsWith("/") && !rawCallbackUrl.startsWith("//")
      ? rawCallbackUrl
      : "/";

  const isRegistered = searchParams.get("registered") === "true";
  const isVerified = searchParams.get("verified") === "true";
  const isReset = searchParams.get("reset") === "true";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showResendPrompt, setShowResendPrompt] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendStatusMsg, setResendStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDevLoading, setIsDevLoading] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(callbackUrl);
    }
  }, [status, router, callbackUrl]);

  const handleResend = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setResendStatusMsg({ type: "error", text: "Please enter your email above." });
      return;
    }
    setIsResending(true);
    setResendStatusMsg(null);

    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResendStatusMsg({ type: "error", text: data.error || "Failed to resend." });
      } else {
        setResendStatusMsg({ type: "success", text: data.message || "Verification email sent!" });
      }
    } catch {
      setResendStatusMsg({ type: "error", text: "Network error. Please try again." });
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");
    setShowResendPrompt(false);
    setResendStatusMsg(null);

    const normalizedEmail = email.trim().toLowerCase();
    const parts = normalizedEmail.split("@");
    if (
      parts.length !== 2 ||
      parts[1] !== "arkajainuniversity.ac.in" ||
      !parts[0]
    ) {
      setErrorMsg("Only @arkajainuniversity.ac.in emails are permitted.");
      return;
    }

    if (!password) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setIsLoading(true);

    startTransition(async () => {
      try {
        const result = await signIn("credentials", {
          email: normalizedEmail,
          password,
          callbackUrl,
          redirect: false,
        });

        if (!result || result.error) {
          if (result?.error && result.error.includes("verify your email")) {
            setErrorMsg("Please verify your email before signing in.");
            setShowResendPrompt(true);
          } else if (
            result?.error &&
            (result.error.includes("Too many") ||
              result.error.includes("rate limit") ||
              result.error.includes("locked"))
          ) {
            setErrorMsg(result.error);
            setShowResendPrompt(false);
          } else {
            setErrorMsg("Invalid email or password");
            setShowResendPrompt(false);
          }
          setIsLoading(false);
          return;
        }

        if (result.ok) {
          router.replace(callbackUrl);
        }
      } catch (err) {
        console.error("Sign in error:", err);
        setErrorMsg("An unexpected error occurred. Please try again.");
        setIsLoading(false);
      }
    });
  };

  const handleDevLogin = async () => {
    if (!devLoginConfig) return;
    setErrorMsg("");
    setIsDevLoading(true);

    try {
      const result = await signIn("dev-login", {
        callbackUrl,
        redirect: false,
      });

      if (!result || result.error) {
        setErrorMsg("Dev login failed.");
        setIsDevLoading(false);
        return;
      }

      if (result.ok) {
        router.replace(callbackUrl);
      }
    } catch (err) {
      console.error("Dev login error:", err);
      setErrorMsg("Dev login failed.");
      setIsDevLoading(false);
    }
  };

  return (
    <>
      {/* Background with academic image & flat frosted overlay */}
      <div
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/auth-bg.jpg')",
        }}
        aria-hidden
      >
        <div
          className="absolute inset-0 backdrop-blur-sm"
          style={{ background: "rgba(248,249,250,0.82)" }}
        />
      </div>

      <main className="min-h-screen flex items-center justify-center p-6">
        <div
          className="w-full max-w-sm overflow-hidden"
          style={{
            background: "#ffffff",
            border: "1px solid #c4c6cf",
            borderRadius: "0.25rem",
            boxShadow:
              "0 1px 3px rgba(0,0,0,0.10), 0 1px 2px rgba(0,0,0,0.06)",
          }}
        >
          {/* Card Header */}
          <header
            className="flex flex-col items-center p-6 text-center"
            style={{
              background: "#ffffff",
              borderBottom: "1px solid #c4c6cf",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="ARKA JAIN University"
              className="h-16 w-auto mx-auto object-contain"
              style={{ marginBottom: "8px" }}
              onError={(e) => {
                const img = e.currentTarget;
                img.style.display = "none";
                const fallback = img.nextElementSibling as HTMLElement | null;
                if (fallback) fallback.style.display = "flex";
              }}
            />
            <div
              aria-hidden
              style={{
                display: "none",
                flexDirection: "column",
                alignItems: "center",
                marginBottom: "8px",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  background: "#002046",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  letterSpacing: "0.12em",
                  padding: "6px 14px",
                  borderRadius: "2px",
                  marginBottom: "4px",
                }}
              >
                ARKA JAIN UNIVERSITY
              </span>
            </div>

            <p
              style={{
                fontSize: "12px",
                fontWeight: 600,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                color: "#44474e",
                marginTop: "4px",
              }}
            >
              Engineering &amp; IT Secure Portal
            </p>
          </header>

          {/* Card Body */}
          <div className="p-6">
            {/* Success alert from sign up redirect */}
            {isRegistered && !errorMsg && (
              <div
                role="status"
                style={{
                  background: "#e8f5e9",
                  border: "1px solid #a5d6a7",
                  color: "#1b5e20",
                  fontSize: "13px",
                  lineHeight: "18px",
                  padding: "10px 12px",
                  borderRadius: "0.25rem",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "18px", color: "#2e7d32" }}
                >
                  check_circle
                </span>
                <span>Account created! Please check your email to verify your account before signing in.</span>
              </div>
            )}

            {/* Success alert from email verified */}
            {isVerified && !errorMsg && (
              <div
                role="status"
                style={{
                  background: "#e8f5e9",
                  border: "1px solid #a5d6a7",
                  color: "#1b5e20",
                  fontSize: "13px",
                  lineHeight: "18px",
                  padding: "10px 12px",
                  borderRadius: "0.25rem",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "18px", color: "#2e7d32" }}
                >
                  verified
                </span>
                <span>Email verified successfully! You may now sign in.</span>
              </div>
            )}

            {/* Success alert from password reset */}
            {isReset && !errorMsg && (
              <div
                role="status"
                style={{
                  background: "#e8f5e9",
                  border: "1px solid #a5d6a7",
                  color: "#1b5e20",
                  fontSize: "13px",
                  lineHeight: "18px",
                  padding: "10px 12px",
                  borderRadius: "0.25rem",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: "18px", color: "#2e7d32" }}
                >
                  check_circle
                </span>
                <span>Password reset successfully! Please sign in with your new password.</span>
              </div>
            )}

            {/* Error alert */}
            {errorMsg && (
              <div
                role="alert"
                style={{
                  background: "#ffebee",
                  border: "1px solid #ffcdd2",
                  color: "#ba1a1a",
                  fontSize: "13px",
                  lineHeight: "18px",
                  padding: "10px 12px",
                  borderRadius: "0.25rem",
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "18px", flexShrink: 0, marginTop: "1px" }}
                  >
                    error
                  </span>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontWeight: 500 }}>{errorMsg}</p>
                    {showResendPrompt && (
                      <div style={{ marginTop: "8px" }}>
                        <button
                          type="button"
                          onClick={handleResend}
                          disabled={isResending}
                          style={{
                            background: "#ba1a1a",
                            color: "#ffffff",
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "5px 10px",
                            borderRadius: "3px",
                            border: "none",
                            cursor: isResending ? "not-allowed" : "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          {isResending ? "Sending..." : "Resend Verification Email"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {resendStatusMsg && (
                  <div
                    style={{
                      marginTop: "8px",
                      paddingTop: "8px",
                      borderTop: "1px dashed #ffcdd2",
                      color: resendStatusMsg.type === "success" ? "#1b5e20" : "#ba1a1a",
                      fontSize: "12px",
                      fontWeight: 500,
                    }}
                  >
                    {resendStatusMsg.text}
                  </div>
                )}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex flex-col"
              style={{ gap: "16px" }}
              noValidate
            >
              {/* Email field */}
              <div className="flex flex-col" style={{ gap: "6px" }}>
                <label
                  htmlFor="email"
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#191c1d",
                  }}
                >
                  Institutional Email
                </label>
                <div style={{ position: "relative" }}>
                  <span
                    className="material-symbols-outlined"
                    aria-hidden
                    style={{
                      position: "absolute",
                      left: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#44474e",
                      opacity: 0.7,
                      fontSize: "20px",
                    }}
                  >
                    mail
                  </span>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@arkajainuniversity.ac.in"
                    disabled={isLoading || isDevLoading}
                    style={{
                      width: "100%",
                      paddingLeft: "40px",
                      paddingRight: "16px",
                      paddingTop: "10px",
                      paddingBottom: "10px",
                      border: "1px solid #c4c6cf",
                      borderRadius: "0.25rem",
                      background: "#ffffff",
                      color: "#191c1d",
                      fontSize: "14px",
                      lineHeight: "20px",
                      outline: "none",
                      boxSizing: "border-box",
                      transition: "border-color 0.15s, box-shadow 0.15s",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "#002046";
                      e.currentTarget.style.boxShadow =
                        "0 0 0 2px rgba(0,32,70,0.10)";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "#c4c6cf";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="flex flex-col" style={{ gap: "6px" }}>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      color: "#191c1d",
                    }}
                  >
                    Password
                  </label>
                  <Link
                    href="/auth/forgot-password"
                    style={{
                      fontSize: "12px",
                      fontWeight: 500,
                      color: "#002046",
                      textDecoration: "underline",
                    }}
                  >
                    Forgot password?
                  </Link>
                </div>
                <div style={{ position: "relative" }}>
                  <span
                    className="material-symbols-outlined"
                    aria-hidden
                    style={{
                      position: "absolute",
                      left: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#44474e",
                      opacity: 0.7,
                      fontSize: "20px",
                    }}
                  >
                    lock
                  </span>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={isLoading || isDevLoading}
                    style={{
                      width: "100%",
                      paddingLeft: "40px",
                      paddingRight: "40px",
                      paddingTop: "10px",
                      paddingBottom: "10px",
                      border: "1px solid #c4c6cf",
                      borderRadius: "0.25rem",
                      background: "#ffffff",
                      color: "#191c1d",
                      fontSize: "14px",
                      lineHeight: "20px",
                      outline: "none",
                      boxSizing: "border-box",
                      transition: "border-color 0.15s, box-shadow 0.15s",
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.borderColor = "#002046";
                      e.currentTarget.style.boxShadow =
                        "0 0 0 2px rgba(0,32,70,0.10)";
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.borderColor = "#c4c6cf";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: 0,
                      color: "#44474e",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "20px" }}
                    >
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLoading || isDevLoading}
                style={{
                  width: "100%",
                  background: isLoading ? "rgba(0,32,70,0.75)" : "#002046",
                  color: "#ffffff",
                  fontSize: "12px",
                  fontWeight: 600,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  padding: "12px 16px",
                  borderRadius: "0.25rem",
                  border: "none",
                  cursor: isLoading || isDevLoading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  transition: "background 0.15s",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                  marginTop: "4px",
                }}
                onMouseEnter={(e) => {
                  if (!isLoading && !isDevLoading)
                    e.currentTarget.style.background = "#1b365d";
                }}
                onMouseLeave={(e) => {
                  if (!isLoading && !isDevLoading)
                    e.currentTarget.style.background = "#002046";
                }}
              >
                {isLoading ? (
                  <>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden
                      style={{ animation: "spin 0.9s linear infinite" }}
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="3"
                        opacity="0.25"
                      />
                      <path
                        fill="currentColor"
                        opacity="0.75"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Signing In…
                  </>
                ) : (
                  <>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden
                      style={{ fontSize: "18px" }}
                    >
                      login
                    </span>
                    Sign In
                  </>
                )}
              </button>
            </form>

            {/* Dev Login button (development only) */}
            {devLoginConfig && (
              <div
                style={{
                  marginTop: "16px",
                  paddingTop: "16px",
                  borderTop: "1px dashed #c4c6cf",
                }}
              >
                <button
                  type="button"
                  onClick={handleDevLogin}
                  disabled={isLoading || isDevLoading}
                  style={{
                    width: "100%",
                    background: "#f0f4f8",
                    color: "#002046",
                    border: "1px dashed #002046",
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.02em",
                    padding: "10px 14px",
                    borderRadius: "0.25rem",
                    cursor:
                      isLoading || isDevLoading ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    if (!isLoading && !isDevLoading)
                      e.currentTarget.style.background = "#e2eaf2";
                  }}
                  onMouseLeave={(e) => {
                    if (!isLoading && !isDevLoading)
                      e.currentTarget.style.background = "#f0f4f8";
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "16px", color: "#002046" }}
                  >
                    developer_mode
                  </span>
                  {isDevLoading
                    ? "Logging in…"
                    : `Dev login as ${devLoginConfig.email} (${devLoginConfig.role})`}
                </button>
              </div>
            )}

            {/* Sign up link */}
            <div
              className="text-center"
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid #edeeef",
              }}
            >
              <p style={{ fontSize: "13px", color: "#44474e", margin: 0 }}>
                Don&apos;t have an account?{" "}
                <Link
                  href="/auth/signup"
                  style={{
                    color: "#002046",
                    fontWeight: 600,
                    textDecoration: "underline",
                  }}
                >
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
