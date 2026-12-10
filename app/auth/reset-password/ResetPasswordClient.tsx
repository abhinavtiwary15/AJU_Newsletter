"use client";

import { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    token ? "" : "No password reset token provided. Please click the link from your email."
  );
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");

    if (!token) {
      setErrorMsg("Missing or invalid reset token. Please request a new link.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setErrorMsg("Password must not exceed 72 bytes.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(
          data.error ||
            "This password reset link is invalid, expired, or has already been used."
        );
      } else {
        setSuccess(true);
      }
    } catch {
      setErrorMsg("A network error occurred. Please try again.");
    } finally {
      setIsLoading(false);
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
          {/* Header */}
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
              Set New Password
            </p>
          </header>

          {/* Body */}
          <div className="p-6">
            {success ? (
              <div className="flex flex-col items-center text-center py-2">
                <div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "50%",
                    background: "#e8f5e9",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "16px",
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "28px", color: "#2e7d32" }}
                  >
                    check_circle
                  </span>
                </div>
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "#002046",
                    margin: "0 0 8px 0",
                  }}
                >
                  Password Reset!
                </h3>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#44474e",
                    margin: "0 0 24px 0",
                    lineHeight: "18px",
                  }}
                >
                  Your password has been reset successfully. You may now sign in
                  with your new credentials.
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/auth/signin?reset=true")}
                  style={{
                    width: "100%",
                    background: "#002046",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    padding: "12px 16px",
                    borderRadius: "0.25rem",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "18px" }}
                  >
                    login
                  </span>
                  Proceed to Sign In
                </button>
              </div>
            ) : (
              <div>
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
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "8px",
                    }}
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontSize: "18px",
                        flexShrink: 0,
                        marginTop: "1px",
                      }}
                    >
                      error
                    </span>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontWeight: 500 }}>{errorMsg}</p>
                      <Link
                        href="/auth/forgot-password"
                        style={{
                          display: "inline-block",
                          marginTop: "6px",
                          fontSize: "12px",
                          color: "#ba1a1a",
                          fontWeight: 600,
                          textDecoration: "underline",
                        }}
                      >
                        Request a new reset link
                      </Link>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  {/* Password field */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="reset-password"
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                        color: "#191c1d",
                      }}
                    >
                      New Password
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
                        lock
                      </span>
                      <input
                        id="reset-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        disabled={isLoading}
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
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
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

                  {/* Confirm Password field */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="reset-confirm-password"
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                        color: "#191c1d",
                      }}
                    >
                      Confirm New Password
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
                        lock_reset
                      </span>
                      <input
                        id="reset-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        disabled={isLoading}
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
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        aria-label={
                          showConfirmPassword
                            ? "Hide password"
                            : "Show password"
                        }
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
                          {showConfirmPassword
                            ? "visibility_off"
                            : "visibility"}
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || !token}
                    style={{
                      width: "100%",
                      background:
                        isLoading || !token
                          ? "rgba(0,32,70,0.75)"
                          : "#002046",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      padding: "12px 16px",
                      borderRadius: "0.25rem",
                      border: "none",
                      cursor:
                        isLoading || !token ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      marginTop: "4px",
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
                        Updating Password…
                      </>
                    ) : (
                      <>
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: "18px" }}
                        >
                          key
                        </span>
                        Reset Password
                      </>
                    )}
                  </button>
                </form>

                <div
                  className="text-center"
                  style={{
                    marginTop: "20px",
                    paddingTop: "16px",
                    borderTop: "1px solid #edeeef",
                  }}
                >
                  <p style={{ fontSize: "13px", color: "#44474e", margin: 0 }}>
                    Remember your password?{" "}
                    <Link
                      href="/auth/signin"
                      style={{
                        color: "#002046",
                        fontWeight: 600,
                        textDecoration: "underline",
                      }}
                    >
                      Sign in
                    </Link>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
