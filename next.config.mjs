function validateStartupEnv() {
  const missing = [];
  const requiredAlways = ["DATABASE_URL", "NEXTAUTH_SECRET", "NEXTAUTH_URL"];
  for (const key of requiredAlways) {
    if (!process.env[key] || process.env[key].trim() === "") {
      missing.push(key);
    }
  }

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
      if (!process.env[key] || process.env[key].trim() === "") {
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

validateStartupEnv();

/** @type {import('next').NextConfig} */
const cspHeader = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline';
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com data:;
  img-src 'self' blob: data: https://*.public.blob.vercel-storage.com https://*.vercel-storage.com;
  connect-src 'self' https://*.vercel-storage.com https://*.upstash.io;
  frame-ancestors 'none';
  object-src 'none';
  base-uri 'self';
  form-action 'self';
`
  .replace(/\s{2,}/g, " ")
  .trim();

const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
