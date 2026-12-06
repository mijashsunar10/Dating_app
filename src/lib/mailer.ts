import "server-only";
import nodemailer from "nodemailer";

// Sends email through SMTP when SMTP_HOST is set (e.g. Gmail with an app password).
// Without it, the email is printed in the terminal running `npm run dev`, so links still work while testing.
const host = process.env.SMTP_HOST;
const transport = host
  ? nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    })
  : null;

export async function sendMail({ to, subject, text }: { to: string; subject: string; text: string }) {
  if (!transport) {
    // On the live site an email that only reaches the server log is lost: fail loudly so it gets fixed.
    if (process.env.NODE_ENV === "production" && !/localhost/.test(process.env.NEXT_PUBLIC_SITE_URL || "localhost")) {
      throw new Error("SMTP_HOST is not set, so emails can't be sent. Add the SMTP settings.");
    }
    console.log(`\n──── Email (SMTP not set up, so it's shown here) ────\nTo: ${to}\nSubject: ${subject}\n\n${text}\n────────────────────────────────────────────\n`);
    return;
  }
  await transport.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text });
}
