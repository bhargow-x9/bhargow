'use client';

import { useState, type FormEvent } from 'react';

/** No server: it opens the visitor's own mail app with the message filled in, addressed to you. */
export default function ContactForm({ to }: { to: string }) {
  const [sent, setSent] = useState(false);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const name = String(data.get('name')).trim();
    const from = String(data.get('email')).trim();
    const message = String(data.get('message')).trim();
    const subject = `Portfolio: message from ${name}`;
    const body = `${message}\n\n${name}\n${from}`;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>Your name<input name="name" autoComplete="name" required maxLength={120} /></label>
      <label>Your email<input name="email" type="email" autoComplete="email" required maxLength={200} /></label>
      <label className="wide">Your message<textarea name="message" rows={5} required maxLength={4000} /></label>
      <button className="btn" type="submit">Send message</button>
      <p className="hint" aria-live="polite">{sent ? 'Your mail app should have opened with the message ready to send.' : 'Opens your mail app with this message filled in.'}</p>
    </form>
  );
}
