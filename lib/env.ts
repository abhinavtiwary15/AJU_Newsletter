/**
 * Environment variables startup validation.
 * Fails the build and server startup if required variables are missing.
 */
export function validateEnv() {
  const missing: string[] = [];

  // Always required variables (development, staging, and production)
  const requiredAlways = ["DATABASE_URL", "NEXTAUTH_SECRET", "NEXTAUTH_URL"];
  for (const key of requiredAlways) {
    if (!process.env[key] || process.env[key]?.trim() === "") {
      missing.push(key);
    }
  }

  // Required strictly in production deployments
  // In development (local laptop / development environment), mail and Upstash are optional.
  // In production (VERCEL_ENV=production, APP_ENV=production, or STRICT_ENV_CHECK=true), they are mandatory.
  const isProduction =
    process.env.APP_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    process.env.DEPLOY_ENV === "production" ||
    process.env.STRICT_ENV_CHECK === "true" ||
    (process.env.NODE_ENV === "production" &&
      process.env.APP_ENV !== "development" &&
      process.env.VERCEL_ENV !== "development");

  if (isProduction) {
    const requiredInProd = [
      "SMTP_HOST",
      "SMTP_PORT",
      "SMTP_USER",
      "SMTP_PASS",
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
    ];
    for (const key of requiredInProd) {
      if (!process.env[key] || process.env[key]?.trim() === "") {
        missing.push(key);
      }
    }
  }

  if (missing.length > 0) {
    const errorMsg = `\n============================================================\n❌ [STARTUP / BUILD FAILURE] Missing required environment variable(s):\n${missing
      .map((k) => `   - ${k}`)
      .join("\n")}\n============================================================\n`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
}

// Run immediately upon import
validateEnv();
