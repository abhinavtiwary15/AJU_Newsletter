"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface DepartmentOption {
  id: number;
  name: string;
}

export default function SignUpClient({
  departments,
}: {
  departments: DepartmentOption[];
}) {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState<string>("");
  const [designation, setDesignation] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const parts = normalizedEmail.split("@");
    if (
      parts.length !== 2 ||
      parts[1] !== "arkajainuniversity.ac.in" ||
      !parts[0]
    ) {
      setErrorMsg(
        "Institutional email must end with @arkajainuniversity.ac.in"
      );
      return;
    }

    if (!departmentId) {
      setErrorMsg("Please select your department.");
      return;
    }

    if (designation.trim().length > 80) {
      setErrorMsg("Designation cannot exceed 80 characters.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    // Check byte length
    const byteLength = new TextEncoder().encode(password).length;
    if (byteLength > 72) {
      setErrorMsg("Password is too long (maximum 72 bytes).");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    startTransition(async () => {
      try {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: normalizedEmail,
            departmentId: Number(departmentId),
            designation: designation.trim() || undefined,
            password,
            confirmPassword,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setErrorMsg(data.error || "Failed to create account.");
          setIsLoading(false);
          return;
        }

        // On success redirect to /auth/signin with ?registered=true
        router.push("/auth/signin?registered=true");
      } catch (err) {
        console.error("Registration error:", err);
        setErrorMsg("An unexpected network error occurred. Please try again.");
        setIsLoading(false);
      }
    });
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

      <main className="min-h-screen flex items-center justify-center p-6 py-12">
        <div
          className="w-full max-w-md overflow-hidden"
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
              className="h-14 w-auto mx-auto object-contain"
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

            <h1
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "#191c1d",
                margin: "4px 0 2px 0",
              }}
            >
              Create Account
            </h1>
            <p
              style={{
                fontSize: "12px",
                fontWeight: 600,
                letterSpacing: "0.05em",
                textTransform: "uppercase",
                color: "#44474e",
                margin: 0,
              }}
            >
              Engineering &amp; IT Department
            </p>
          </header>

          {/* Card Body */}
          <div className="p-6">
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
                  style={{ fontSize: "18px", flexShrink: 0, marginTop: "1px" }}
                >
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="flex flex-col"
              style={{ gap: "14px" }}
              noValidate
            >
              {/* Full Name */}
              <div className="flex flex-col" style={{ gap: "5px" }}>
                <label
                  htmlFor="signup-name"
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#191c1d",
                  }}
                >
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  disabled={isLoading}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #c4c6cf",
                    borderRadius: "0.25rem",
                    background: "#ffffff",
                    color: "#191c1d",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Institutional Email */}
              <div className="flex flex-col" style={{ gap: "5px" }}>
                <label
                  htmlFor="signup-email"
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
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@arkajainuniversity.ac.in"
                  disabled={isLoading}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #c4c6cf",
                    borderRadius: "0.25rem",
                    background: "#ffffff",
                    color: "#191c1d",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
                <span style={{ fontSize: "11px", color: "#44474e" }}>
                  Must end with @arkajainuniversity.ac.in
                </span>
              </div>

              {/* Department */}
              <div className="flex flex-col" style={{ gap: "5px" }}>
                <label
                  htmlFor="signup-department"
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#191c1d",
                  }}
                >
                  Department
                </label>
                <select
                  id="signup-department"
                  required
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  disabled={isLoading}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #c4c6cf",
                    borderRadius: "0.25rem",
                    background: "#ffffff",
                    color: departmentId ? "#191c1d" : "#74777f",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="" disabled>
                    Select your department
                  </option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id} style={{ color: "#191c1d" }}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Designation */}
              <div className="flex flex-col" style={{ gap: "5px" }}>
                <label
                  htmlFor="signup-designation"
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#191c1d",
                  }}
                >
                  Designation / Academic Year
                </label>
                <input
                  id="signup-designation"
                  type="text"
                  maxLength={80}
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g. 3rd Year B.Tech CSE"
                  disabled={isLoading}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #c4c6cf",
                    borderRadius: "0.25rem",
                    background: "#ffffff",
                    color: "#191c1d",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Password */}
              <div className="flex flex-col" style={{ gap: "5px" }}>
                <label
                  htmlFor="signup-password"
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
                <div style={{ position: "relative" }}>
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    disabled={isLoading}
                    style={{
                      width: "100%",
                      padding: "9px 36px 9px 12px",
                      border: "1px solid #c4c6cf",
                      borderRadius: "0.25rem",
                      background: "#ffffff",
                      color: "#191c1d",
                      fontSize: "14px",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute",
                      right: "10px",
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
                      style={{ fontSize: "18px" }}
                    >
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="flex flex-col" style={{ gap: "5px" }}>
                <label
                  htmlFor="signup-confirm-password"
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: "#191c1d",
                  }}
                >
                  Confirm Password
                </label>
                <input
                  id="signup-confirm-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  disabled={isLoading}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    border: "1px solid #c4c6cf",
                    borderRadius: "0.25rem",
                    background: "#ffffff",
                    color: "#191c1d",
                    fontSize: "14px",
                    outline: "none",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Submit button */}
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
                  transition: "background 0.15s",
                  boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                  marginTop: "8px",
                }}
                onMouseEnter={(e) => {
                  if (!isLoading) e.currentTarget.style.background = "#1b365d";
                }}
                onMouseLeave={(e) => {
                  if (!isLoading) e.currentTarget.style.background = "#002046";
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
                    Creating Account…
                  </>
                ) : (
                  <>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden
                      style={{ fontSize: "18px" }}
                    >
                      person_add
                    </span>
                    Create Account
                  </>
                )}
              </button>
            </form>

            {/* Back to sign in link */}
            <div
              className="text-center"
              style={{
                marginTop: "20px",
                paddingTop: "16px",
                borderTop: "1px solid #edeeef",
              }}
            >
              <p style={{ fontSize: "13px", color: "#44474e", margin: 0 }}>
                Already have an account?{" "}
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
        </div>
      </main>
    </>
  );
}
