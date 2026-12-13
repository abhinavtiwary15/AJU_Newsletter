"use client";

import Icon from "@/components/Icon";
import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function VerifyClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const deliveryPending = !token && searchParams.get("delivery") === "pending";
  const verificationRequest = useRef<{
    token: string;
    result: Promise<{ ok: boolean; message?: string; error?: string }>;
  }>(null);

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState<string>(
    token
      ? "Verifying your institutional email address..."
      : deliveryPending
        ? "Your account is pending verification. We couldn't send the email. Enter your university email below to resend it. If prompted, wait one minute before trying again."
        : "No verification token provided. Please click the link received in your email."
  );

  // Resend state if token is expired/invalid
  const [resendEmail, setResendEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!token) return;

    let isMounted = true;

    async function verify() {
      try {
        // The replayed effect subscribes to the same single-use request.
        if (verificationRequest.current?.token !== token && token) {
          verificationRequest.current = {
            token,
            result: fetch("/api/auth/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token }),
            }).then(async (res) => {
              const { message, error } = await res.json();
              return { ok: res.ok, message, error };
            }),
          };
        }
        const data = await verificationRequest.current?.result;
        if (!isMounted || !data) return;
        if (data.ok) {
          setStatus("success");
          setMessage(
            data.message || "Your email has been verified successfully!"
          );
        } else {
          setStatus("error");
          setMessage(
            data.error ||
              "This verification link is invalid, expired, or has already been used."
          );
        }
      } catch {
        if (!isMounted) return;
        setStatus("error");
        setMessage("A network error occurred. Please check your connection.");
      }
    }

    verify();

    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = resendEmail.trim().toLowerCase();
    if (!normalized) return;

    setIsResending(true);
    setResendStatus(null);

    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalized }),
      });
      const data = await res.json();

      if (!res.ok) {
        setResendStatus({
          type: "error",
          text: data.error || "Failed to resend verification email.",
        });
      } else {
        setResendStatus({
          type: "success",
          text:
            data.message ||
            "Verification email sent! Please check your inbox.",
        });
      }
    } catch {
      setResendStatus({
        type: "error",
        text: "Network error. Please try again.",
      });
    } finally {
      setIsResending(false);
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
              Email Verification
            </p>
          </header>

          {/* Body */}
          <div className="p-6">
            {status === "loading" && (
              <div className="flex flex-col items-center text-center py-6">
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden
                  style={{
                    animation: "spin 0.9s linear infinite",
                    color: "#002046",
                    marginBottom: "16px",
                  }}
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
                    opacity="0.85"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                <h3
                  style={{
                    fontSize: "15px",
                    fontWeight: 600,
                    color: "#002046",
                    margin: "0 0 8px 0",
                  }}
                >
                  Verifying Email
                </h3>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#44474e",
                    margin: 0,
                    lineHeight: "18px",
                  }}
                >
                  Please wait while we verify your institutional account…
                </p>
              </div>
            )}

            {status === "success" && (
              <div className="flex flex-col items-center text-center py-4">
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
                  <Icon name="check_circle"
                    style={{ fontSize: "28px", color: "#2e7d32" }} />
                </div>
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    color: "#002046",
                    margin: "0 0 8px 0",
                  }}
                >
                  Email Verified!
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
                <button
                  type="button"
                  onClick={() => router.push("/auth/signin?verified=true")}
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
                  <Icon name="login"
                    style={{ fontSize: "18px" }} />
                  Proceed to Sign In
                </button>
              </div>
            )}

            {status === "error" && (
              <div>
                <div
                  role="alert"
                  style={{
                    background: "#ffebee",
                    border: "1px solid #ffcdd2",
                    color: "#ba1a1a",
                    fontSize: "13px",
                    lineHeight: "18px",
                    padding: "12px",
                    borderRadius: "0.25rem",
                    marginBottom: "20px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                  }}
                >
                  <Icon name="error"
                    style={{
                      fontSize: "18px",
                      flexShrink: 0,
                      marginTop: "1px",
                    }} />
                  <div>
                    <strong style={{ display: "block", marginBottom: "2px" }}>
                      {deliveryPending ? "Verification Pending" : "Verification Failed"}
                    </strong>
                    <span>{message}</span>
                  </div>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #c4c6cf",
                    paddingTop: "16px",
                    marginTop: "8px",
                  }}
                >
                  <h4
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      color: "#191c1d",
                      margin: "0 0 10px 0",
                    }}
                  >
                    Request New Verification Link
                  </h4>
                  <form onSubmit={handleResend} className="flex flex-col gap-3">
                    <input
                      type="email"
                      required
                      placeholder="yourname@arkajainuniversity.ac.in"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      disabled={isResending}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        border: "1px solid #c4c6cf",
                        borderRadius: "0.25rem",
                        fontSize: "13px",
                        color: "#191c1d",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                    <button
                      type="submit"
                      disabled={isResending}
                      style={{
                        background: "#002046",
                        color: "#ffffff",
                        fontSize: "11px",
                        fontWeight: 600,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                        padding: "10px 14px",
                        borderRadius: "0.25rem",
                        border: "none",
                        cursor: isResending ? "not-allowed" : "pointer",
                      }}
                    >
                      {isResending ? "Sending…" : "Resend Verification Email"}
                    </button>
                  </form>

                  {resendStatus && (
                    <div
                      style={{
                        marginTop: "10px",
                        fontSize: "12px",
                        color:
                          resendStatus.type === "success"
                            ? "#1b5e20"
                            : "#ba1a1a",
                        fontWeight: 500,
                      }}
                    >
                      {resendStatus.text}
                    </div>
                  )}
                </div>

                <div
                  className="text-center"
                  style={{
                    marginTop: "20px",
                    paddingTop: "16px",
                    borderTop: "1px solid #edeeef",
                  }}
                >
                  <Link
                    href="/auth/signin"
                    style={{
                      color: "#002046",
                      fontSize: "13px",
                      fontWeight: 600,
                      textDecoration: "underline",
                    }}
                  >
                    Back to Sign In
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
