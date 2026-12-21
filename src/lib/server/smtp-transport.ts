import nodemailer from 'nodemailer';
import { entschluesseln, type MailKonfiguration } from './mail-einstellungen';
import { smtpZielAufloesen } from './smtp-ziel';

export async function erstelleSmtpTransport(smtp: NonNullable<MailKonfiguration['smtp']>) {
  if (!smtp.geheimnis) throw new Error('SMTP-Konfiguration unvollständig.');
  const adresse = await smtpZielAufloesen(smtp.host, smtp.port, smtp.secure);
  return nodemailer.createTransport({
    host: adresse, port: smtp.port, secure: smtp.secure, requireTLS: !smtp.secure,
    tls: { servername: smtp.host, rejectUnauthorized: true },
    auth: { user: smtp.benutzername, pass: entschluesseln(smtp.geheimnis) },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
  });
}
