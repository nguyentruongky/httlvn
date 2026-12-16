import nodemailer from 'nodemailer';

export async function sendSmtpEmail(message: { to: string; subject: string; text: string }) {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);
  const secureSetting = process.env.SMTP_SECURE?.trim().toLowerCase();
  if (!host || !user || !pass) throw new Error('Missing SMTP_HOST, SMTP_USER or SMTP_PASS');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid SMTP_PORT');
  if (secureSetting && !['true', 'false', '1', '0'].includes(secureSetting)) throw new Error('Invalid SMTP_SECURE');
  const secure = secureSetting ? ['true', '1'].includes(secureSetting) : port === 465;
  const transport = nodemailer.createTransport({
    host, port, secure,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  const from = process.env.SMTP_FROM?.trim() || process.env.EDIT_REQUEST_EMAIL_FROM?.trim() || user;
  const result = await transport.sendMail({ from, ...message });
  if (!result.accepted?.length) throw new Error('SMTP server did not accept the notification recipient');
  return result.messageId;
}
