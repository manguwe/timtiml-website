'use client';

import { useEffect, useMemo, useState } from 'react';
import { serviceSlug, wa } from '@/lib/site';
import type { Contact, ServiceKind } from '@/lib/site-content';

interface ServiceOpt { title: string; kind: ServiceKind }
type Def = { key: string; label: string; type: 'text' | 'select' | 'textarea' | 'checks'; options?: string[]; placeholder?: string };

/** Extra questions that make a quote accurate, depending on the kind of service. */
const EXTRA: Record<ServiceKind, Def[]> = {
  design: [
    { key: 'dtype', label: 'What do you need designed?', type: 'select', options: ['Poster', 'Flyer', 'Logo / brand identity', 'Business card', 'Social media post', 'Invitation', 'Banner', 'Other'] },
    { key: 'text', label: 'Text / details to appear on it', type: 'textarea', placeholder: 'Event name, date, venue, contacts, prices…' },
    { key: 'style', label: 'Colours or style you like', type: 'text', placeholder: 'e.g. blue and gold, modern, bold' },
    { key: 'size', label: 'Size or where it will be used', type: 'text', placeholder: 'e.g. A4 print, Instagram, WhatsApp status' },
  ],
  web: [
    { key: 'wtype', label: 'What kind of website?', type: 'select', options: ['Business website', 'Online shop', 'Portfolio', 'School / church / NGO', 'Landing page', 'Other'] },
    { key: 'pages', label: 'Pages or sections you want', type: 'text', placeholder: 'e.g. Home, About, Services, Gallery, Contact' },
    { key: 'features', label: 'Features', type: 'checks', options: ['Enquiry / contact buttons', 'WhatsApp button', 'Online payments', 'Blog / news', 'Booking', 'Easy way for me to edit content', 'More than one language'] },
    { key: 'domain', label: 'Do you already have a domain and hosting?', type: 'select', options: ['Not sure', 'Yes', 'No'] },
    { key: 'content', label: 'Is your text and pictures ready?', type: 'select', options: ['Partly', 'Yes', 'No — I need help'] },
  ],
  app: [
    { key: 'platform', label: 'Which phones?', type: 'select', options: ['Android', 'iPhone', 'Both', 'Not sure'] },
    { key: 'purpose', label: 'What is the app for?', type: 'text', placeholder: 'One sentence' },
    { key: 'features', label: 'Main things it must do', type: 'textarea', placeholder: 'List the key features' },
    { key: 'needs', label: 'It needs', type: 'checks', options: ['User accounts / login', 'Online payments', 'Works without internet', 'Admin dashboard', 'Notifications', 'Reports'] },
    { key: 'have', label: 'Do you already have a design or system?', type: 'select', options: ['No — starting from scratch', 'A rough sketch', 'A full design', 'An existing app to improve'] },
  ],
  other: [],
};

const DEADLINES = ['As soon as possible', 'Within a week', 'Within two weeks', 'Within a month', "I'm flexible"];

export function RequestForm({ services, contact }: { services: ServiceOpt[]; contact: Pick<Contact, 'whatsapp' | 'whatsapp2' | 'phone2' | 'email' | 'phone'> }) {
  const [serviceIdx, setServiceIdx] = useState(0);
  const [v, setV] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, string[]>>({});
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

  // Preselect from /request?service=graphic-design
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get('service');
    const i = services.findIndex((s) => serviceSlug(s.title) === want);
    if (i >= 0) setServiceIdx(i);
  }, [services]);

  const service = services[serviceIdx];
  const extras = useMemo(() => (service ? EXTRA[service.kind] : []), [service]);
  const set = (k: string) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));
  const toggle = (k: string, opt: string) => setChecks((c) => ({ ...c, [k]: c[k]?.includes(opt) ? c[k].filter((x) => x !== opt) : [...(c[k] ?? []), opt] }));

  const lines = (): string[] => {
    const clip = (t: string | undefined) => (t ?? '').trim().replace(/\s+/g, ' ').slice(0, 800);
    const out: string[] = [`Service: ${service?.title ?? 'Other'}`, `Name: ${clip(v.name)}`];
    if (clip(v.phone)) out.push(`Phone / WhatsApp: ${clip(v.phone)}`);
    if (clip(v.email)) out.push(`Email: ${clip(v.email)}`);
    if (clip(v.org)) out.push(`Business / organisation: ${clip(v.org)}`);
    for (const d of extras) {
      const val = d.type === 'checks' ? (checks[d.key] ?? []).join(', ') : d.type === 'select' ? v[d.key] ?? d.options?.[0] ?? '' : clip(v[d.key]);
      if (val) out.push(`${d.label}: ${val}`);
    }
    out.push(`What I need: ${clip(v.description)}`);
    if (clip(v.budget)) out.push(`Budget: ${clip(v.budget)}`);
    out.push(`When: ${v.deadline || DEADLINES[0]}`);
    return out;
  };

  const message = () => `Hello TIMTIML! I would like to request a quote.\n\n${lines().join('\n')}`;
  const subject = () => `Quote request: ${service?.title ?? 'Enquiry'} — ${(v.name ?? '').trim().slice(0, 60)}`;
  const fail = (t: string) => (setError(t), false);

  function check(): boolean {
    setNote('');
    if (!(v.name ?? '').trim()) return fail('Please enter your name.');
    if (!(v.phone ?? '').trim() && !(v.email ?? '').trim()) return fail('Please give a phone/WhatsApp number or an email so we can reply.');
    if ((v.description ?? '').trim().length < 10) return fail('Please describe what you need (a sentence or two).');
    setError('');
    return true;
  }

  function viaWhatsApp(number: string) {
    if (!check()) return;
    window.open(wa(message(), number), '_blank', 'noopener,noreferrer');
    setNote('WhatsApp should now open with your request already written. Press Send there — nothing is sent until you do.');
  }
  function viaEmail() {
    if (!check()) return;
    window.open(`mailto:${contact.email}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(message())}`, '_self');
    setNote('Your email app should now open with the request already written. Press Send there — nothing is sent until you do. (No email app? Use Copy and paste it into any email to us.)');
  }
  async function copy() {
    if (!check()) return;
    try {
      await navigator.clipboard.writeText(message());
      setNote(`Copied! Paste it into WhatsApp or an email to ${contact.email}.`);
    } catch {
      setNote('Your browser blocked copying. Please use one of the Send buttons instead.');
    }
  }

  return (
    <div className="wa-form req-form">
      <div className="wa-form-title">📋 Request a quote</div>
      <div className="wa-form-sub">Answer a few quick questions. Then choose how to send it — WhatsApp or email — and your app opens with everything filled in.</div>

      <div className="wa-form-grid">
        <div className="wa-field wa-form-full">
          <label htmlFor="rq-service">Which service do you need?</label>
          <select id="rq-service" value={serviceIdx} onChange={(e) => setServiceIdx(Number(e.target.value))}>
            {services.map((s, i) => (
              <option key={s.title} value={i}>{s.title}</option>
            ))}
          </select>
        </div>
        <div className="wa-field"><label htmlFor="rq-name">Your name *</label><input id="rq-name" type="text" autoComplete="name" value={v.name ?? ''} onChange={set('name')} /></div>
        <div className="wa-field"><label htmlFor="rq-phone">Phone / WhatsApp</label><input id="rq-phone" type="tel" autoComplete="tel" placeholder="+260…" value={v.phone ?? ''} onChange={set('phone')} /></div>
        <div className="wa-field"><label htmlFor="rq-email">Email</label><input id="rq-email" type="email" autoComplete="email" value={v.email ?? ''} onChange={set('email')} /></div>
        <div className="wa-field"><label htmlFor="rq-org">Business / organisation (optional)</label><input id="rq-org" type="text" value={v.org ?? ''} onChange={set('org')} /></div>

        {extras.map((d) => (
          <div key={`${service?.kind}-${d.key}`} className={`wa-field${d.type === 'textarea' || d.type === 'checks' ? ' wa-form-full' : ''}`}>
            <label htmlFor={`rq-${d.key}`}>{d.label}</label>
            {d.type === 'select' && (
              <select id={`rq-${d.key}`} value={v[d.key] ?? d.options?.[0] ?? ''} onChange={set(d.key)}>
                {d.options?.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            )}
            {d.type === 'text' && <input id={`rq-${d.key}`} type="text" placeholder={d.placeholder} value={v[d.key] ?? ''} onChange={set(d.key)} />}
            {d.type === 'textarea' && <textarea id={`rq-${d.key}`} placeholder={d.placeholder} value={v[d.key] ?? ''} onChange={set(d.key)} />}
            {d.type === 'checks' && (
              <div className="wa-checks">
                {d.options?.map((o) => (
                  <label key={o} className="wa-check"><input type="checkbox" checked={checks[d.key]?.includes(o) ?? false} onChange={() => toggle(d.key, o)} /> {o}</label>
                ))}
              </div>
            )}
          </div>
        ))}

        <div className="wa-field wa-form-full"><label htmlFor="rq-description">Tell us what you need *</label><textarea id="rq-description" placeholder="Describe your project, your business and what you want to achieve." value={v.description ?? ''} onChange={set('description')} /></div>
        <div className="wa-field"><label htmlFor="rq-budget">Budget (optional)</label><input id="rq-budget" type="text" placeholder="e.g. K500 or $50" value={v.budget ?? ''} onChange={set('budget')} /></div>
        <div className="wa-field">
          <label htmlFor="rq-deadline">When do you need it?</label>
          <select id="rq-deadline" value={v.deadline ?? DEADLINES[0]} onChange={set('deadline')}>
            {DEADLINES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="req-error" role="alert">⚠️ {error}</div>}

      <div className="req-actions">
        {contact.whatsapp && <button type="button" className="req-btn req-btn-wa" onClick={() => viaWhatsApp(contact.whatsapp)}>💬 Send on WhatsApp</button>}
        {contact.whatsapp2 && <button type="button" className="req-btn req-btn-wa" onClick={() => viaWhatsApp(contact.whatsapp2)}>💬 WhatsApp (2nd number{contact.phone2 ? `: ${contact.phone2}` : ''})</button>}
        {contact.email && <button type="button" className="req-btn req-btn-email" onClick={viaEmail}>✉️ Send by email</button>}
        <button type="button" className="req-btn req-btn-ghost" onClick={copy}>📋 Copy request</button>
      </div>
      {note && <p className="req-note">{note}</p>}
      <p className="req-privacy">Nothing is stored on this website. Your request goes straight from your own WhatsApp or email app to us.</p>
    </div>
  );
}
