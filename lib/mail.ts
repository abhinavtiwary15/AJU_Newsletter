import nodemailer from "nodemailer";

interface SendMailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
  actionUrl: string;
  actionLabel: string;
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  actionUrl,
  actionLabel,
}: SendMailOptions): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || "no-reply@arkajainuniversity.ac.in";

  const hasSmtp = Boolean(host && user && pass);

  if (hasSmtp) {
    const transporter = nodemailer.createTransport({
      host,
      port: port || 587,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
    return;
  }

  // If no credentials configured:
  const isProduction = process.env.NODE_ENV === "production";
  if (isProduction) {
    console.error("[MAIL] Cannot send email in production: SMTP credentials are not configured.");
    throw new Error("Email service is not configured.");
  }

  // Development fallback: print the link in a clear terminal box. NEVER print links in production.
  const linkLine = `Link:    ${actionUrl}`;
  const boxWidth = Math.max(72, linkLine.length + 2);
  const line = "─".repeat(boxWidth);
  const borderTop = `┌${line}┐`;
  const borderBottom = `└${line}┘`;
  const pad = (str: string) => `│ ${str.padEnd(boxWidth - 2)} │`;

  console.log(`\n${borderTop}`);
  console.log(pad(`[DEV EMAIL] ${actionLabel.toUpperCase()}`));
  console.log(`├${line}┤`);
  console.log(pad(`To:      ${to}`));
  console.log(pad(`Subject: ${subject}`));
  console.log(pad(`Action:  ${actionLabel}`));
  console.log(pad(linkLine));
  console.log(`${borderBottom}\n`);
}

export async function sendVerificationEmail(email: string, rawToken: string): Promise<void> {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const verifyUrl = `${baseUrl}/auth/verify?token=${encodeURIComponent(rawToken)}`;

  const subject = "Verify your ARKA JAIN University account";
  const text = `Welcome to ARKA JAIN University Newsletter Portal.\n\nPlease verify your email address by clicking the link below (valid for 24 hours):\n\n${verifyUrl}\n\nIf you did not sign up for this account, please ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #c4c6cf; background-color: #ffffff;">
      <h2 style="color: #002046; margin-top: 0;">ARKA JAIN University</h2>
      <p style="color: #1b365d; font-size: 16px;">Please verify your email address to complete your registration.</p>
      <div style="margin: 28px 0;">
        <a href="${verifyUrl}" style="background-color: #002046; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; display: inline-block;">
          Verify Email Address
        </a>
      </div>
      <p style="color: #555555; font-size: 13px;">This verification link will expire in 24 hours.</p>
      <p style="color: #777777; font-size: 12px; margin-top: 24px; border-top: 1px solid #eeeeee; padding-top: 12px;">If button doesn't work, copy and paste this link into your browser:<br/><a href="${verifyUrl}" style="color: #002046;">${verifyUrl}</a></p>
    </div>
  `;

  await sendEmail({
    to: email,
    subject,
    text,
    html,
    actionUrl: verifyUrl,
    actionLabel: "Verify Email",
  });
}

export async function sendPasswordResetEmail(email: string, rawToken: string): Promise<void> {
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  const resetUrl = `${baseUrl}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

  const subject = "Reset your ARKA JAIN University password";
  const text = `A password reset was requested for your account at ARKA JAIN University Newsletter Portal.\n\nClick the link below to set a new password (valid for 1 hour):\n\n${resetUrl}\n\nIf you did not request a password reset, you can safely ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #c4c6cf; background-color: #ffffff;">
      <h2 style="color: #002046; margin-top: 0;">ARKA JAIN University</h2>
      <p style="color: #1b365d; font-size: 16px;">A password reset was requested for your account.</p>
      <div style="margin: 28px 0;">
        <a href="${resetUrl}" style="background-color: #002046; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p style="color: #555555; font-size: 13px;">This password reset link will expire in 1 hour.</p>
      <p style="color: #777777; font-size: 12px; margin-top: 24px; border-top: 1px solid #eeeeee; padding-top: 12px;">If button doesn't work, copy and paste this link into your browser:<br/><a href="${resetUrl}" style="color: #002046;">${resetUrl}</a></p>
    </div>
  `;

  await sendEmail({
    to: email,
    subject,
    text,
    html,
    actionUrl: resetUrl,
    actionLabel: "Reset Password",
  });
}
