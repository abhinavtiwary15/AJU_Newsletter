"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [validationError, setValidationError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError("");

    const normalizedEmail = email.trim().toLowerCase();
    const parts = normalizedEmail.split("@");
    if (
      parts.length !== 2 ||
      parts[1] !== "arkajainuniversity.ac.in" ||
      !parts[0]
    ) {
      setValidationError("Only @arkajainuniversity.ac.in emails are permitted.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data = await res.json();
      if (!res.ok) {
        setValidationError(data.error || "Too many password recovery requests. Please try again later.");
        return;
      }

      setMessage(
        data.message ||
          "If an account with that email exists, we have sent instructions to reset your password."
      );
      setSubmitted(true);
    } catch {
      setValidationError("A network error occurred. Please try again.");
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
              Password Recovery
            </p>
          </header>

          {/* Body */}
          <div className="p-6">
            {submitted ? (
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
                    mail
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
                  Check Your Email
                </h3>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#44474e",
                    margin: "0 0 24px 0",
                    lineHeight: "18px",
                  }}
                >
                  {message}
                </p>
                <Link
                  href="/auth/signin"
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
                    textDecoration: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxSizing: "border-box",
                  }}
                >
                  Return to Sign In
                </Link>
              </div>
            ) : (
              <div>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#44474e",
                    margin: "0 0 16px 0",
                    lineHeight: "18px",
                  }}
                >
                  Enter your registered institutional email address. If an
                  account exists, we will send you a password reset link.
                </p>

                {validationError && (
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
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: "18px", flexShrink: 0 }}
                    >
                      error
                    </span>
                    <span>{validationError}</span>
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="forgot-email"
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
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        autoFocus
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="yourname@arkajainuniversity.ac.in"
                        disabled={isLoading}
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
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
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
                      cursor: isLoading ? "not-allowed" : "pointer",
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
                        Sending…
                      </>
                    ) : (
                      <>
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: "18px" }}
                        >
                          send
                        </span>
                        Send Reset Link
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
