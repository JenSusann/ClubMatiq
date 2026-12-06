import 'dotenv/config';
import { ObjectId } from 'mongodb';
import { db } from './mongodb';
import { randomUUID } from 'node:crypto';
import nodemailer from 'nodemailer';
import { versendeMicrosoft365Mail } from './microsoft365';
import { entschluesseln, ladeMailKonfiguration } from './mail-einstellungen';

function escapeHtml(wert: string): string {
  return wert.replace(/[&<>"']/g, (zeichen) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[zeichen] ?? zeichen);
}

export async function versendeEinladung(daten: {
  email: string;
  vorname: string;
  verein: string;
  link: string;
  ablaufdatum: Date;
  vereinId?: string;
}): Promise<{ id: string }> {
  if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo') throw new Error('E-Mail-Versand ist in der Demo deaktiviert.');
  const textInhalt = `Hallo ${daten.vorname},\n\nDu wurdest zu ${daten.verein} auf ClubMatiq eingeladen.\n\nRegistriere dich hier: ${daten.link}\n\nDer Link ist bis ${daten.ablaufdatum.toLocaleDateString('de-CH')} gültig.\n\nClubMatiq`;
  const htmlInhalt = `<p>Hallo ${escapeHtml(daten.vorname)},</p><p>Du wurdest zu <strong>${escapeHtml(daten.verein)}</strong> auf ClubMatiq eingeladen.</p><p><a href="${escapeHtml(daten.link)}">Einladung annehmen</a></p><p>Gültig bis ${daten.ablaufdatum.toLocaleDateString('de-CH')}.</p><p>ClubMatiq</p>`;
  if (daten.vereinId) {
    const mail = await ladeMailKonfiguration(daten.vereinId);
    if (mail.methode === 'microsoft365') {
      if (!mail.microsoft365) throw new Error('Microsoft-365-Konfiguration unvollständig.');
      await versendeMicrosoft365Mail(mail.microsoft365, {
        an: daten.email, betreff: `Einladung zu ${daten.verein} auf ClubMatiq`, text: textInhalt, html: htmlInhalt
      });
      return { id: `m365-${randomUUID()}` };
    }
    if (mail.methode === 'smtp') {
      const smtp = mail.smtp;
      if (!smtp?.geheimnis) throw new Error('SMTP-Konfiguration unvollständig.');
      const transport = nodemailer.createTransport({
        host: smtp.host, port: smtp.port, secure: smtp.secure, requireTLS: !smtp.secure,
        auth: { user: smtp.benutzername, pass: entschluesseln(smtp.geheimnis) },
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
      });
      const ergebnis = await transport.sendMail({
        from: smtp.absender, to: daten.email,
        subject: `Einladung zu ${daten.verein} auf ClubMatiq`,
        text: textInhalt, html: htmlInhalt
      });
      return { id: ergebnis.messageId };
    }
  }
  const apiKey = process.env.RESEND_API_KEY;
  const absender = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !absender) {
    throw new Error('RESEND_API_KEY oder RESEND_FROM_EMAIL fehlt.');
  }

  const antwort = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: absender,
      to: [daten.email],
      subject: `Einladung zu ${daten.verein} auf ClubMatiq`,
      text: `Hallo ${daten.vorname},\n\nDu wurdest zu ${daten.verein} auf ClubMatiq eingeladen.\n\nRegistriere dich hier: ${daten.link}\n\nDer Link ist bis ${daten.ablaufdatum.toLocaleDateString('de-CH')} gültig.\n\nFalls du diese Einladung nicht erwartest, kannst du sie ignorieren.\n\nClubMatiq`,
      html: `<p>Hallo ${escapeHtml(daten.vorname)},</p><p>Du wurdest zu <strong>${escapeHtml(daten.verein)}</strong> auf ClubMatiq eingeladen.</p><p><a href="${escapeHtml(daten.link)}">Einladung annehmen</a></p><p>Gültig bis ${daten.ablaufdatum.toLocaleDateString('de-CH')}.</p><p>Falls du diese Einladung nicht erwartest, kannst du sie ignorieren.</p><p>ClubMatiq</p>`
    }),
    signal: AbortSignal.timeout(15000)
  });

  if (!antwort.ok) {
    console.error('Resend API Fehler:', antwort.status);
    throw new Error('Der E-Mail-Versand ist fehlgeschlagen.');
  }

  const ergebnis: unknown = await antwort.json();
  if (!ergebnis || typeof ergebnis !== 'object' || !('id' in ergebnis) || typeof ergebnis.id !== 'string') {
    throw new Error('Resend hat keine Versand-ID zurückgegeben.');
  }
  return { id: ergebnis.id };
}

export async function versendePasswortResetMail(daten: {
  vereinId: string;
  email: string;
  link?: string;
}): Promise<void> {
  if (process.env.MONGODB_DB_NAME === 'clubmatiq_demo') throw new Error('E-Mail-Versand ist in der Demo deaktiviert.');
  const betreff = daten.link ? 'ClubMatiq – Passwort zurücksetzen' : 'ClubMatiq – Passwort geändert';
  const text = daten.link
    ? `Du kannst dein Passwort innerhalb von 30 Minuten zurücksetzen: ${daten.link}\n\nFalls du dies nicht angefordert hast, ignoriere diese Nachricht.`
    : 'Dein Passwort wurde geändert. Falls du dies nicht selbst veranlasst hast, kontaktiere deine Vereinsadministration.';
  const html = daten.link
    ? `<p><a href="${escapeHtml(daten.link)}">Passwort zurücksetzen</a></p><p>Der Link ist 30 Minuten gültig. Falls du dies nicht angefordert hast, ignoriere diese Nachricht.</p>`
    : `<p>${escapeHtml(text)}</p>`;
  const mail = await ladeMailKonfiguration(daten.vereinId);
  if (mail.methode === 'microsoft365' && mail.microsoft365) {
    await versendeMicrosoft365Mail(mail.microsoft365, { an: daten.email, betreff, text, html });
    return;
  }
  if (mail.methode === 'smtp' && mail.smtp?.geheimnis) {
    const smtp = mail.smtp;
    const transport = nodemailer.createTransport({
      host: smtp.host, port: smtp.port, secure: smtp.secure, requireTLS: !smtp.secure,
      auth: { user: smtp.benutzername, pass: entschluesseln(smtp.geheimnis!) },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
    });
    await transport.sendMail({ from: smtp.absender, to: daten.email, subject: betreff, text, html });
    return;
  }
  // Resend is allowed only when explicitly selected by this club.
  if (mail.methode === 'resend') {
    const verein = await db.collection('vereine').findOne({ _id: new ObjectId(daten.vereinId) });
    if (verein?.mailEinstellungen?.methode === 'resend') {
      const apiKey = process.env.RESEND_API_KEY;
      const absender = process.env.RESEND_FROM_EMAIL;
      if (!apiKey || !absender) throw new Error('Resend-Konfiguration unvollständig.');
      const antwort = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: absender, to: [daten.email], subject: betreff, text, html }),
        signal: AbortSignal.timeout(15000)
      });
      if (!antwort.ok) throw new Error('Passwort-Reset-Mailversand fehlgeschlagen.');
      return;
    }
  }
  throw new Error('Kein vereinsbezogener Passwort-Reset-Mailversand konfiguriert.');
}
