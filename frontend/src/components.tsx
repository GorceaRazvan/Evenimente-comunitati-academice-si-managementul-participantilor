import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from './format';
import type { Event } from './types';

export function PageHeading({ title, text }: { title: string; text?: string }) {
  return (
    <header className="page-heading">
      <h1>{title}</h1>
      {text && <p className="muted">{text}</p>}
    </header>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status.startsWith('rating-')) {
    return <span className="badge">{status.slice(7)}/5</span>;
  }
  const labels: Record<string, string> = {
    confirmed: 'Confirmată',
    cancelled: 'Anulată',
  };
  return <span className={`badge ${status === 'cancelled' ? 'cancelled' : ''}`}>{labels[status] ?? status}</span>;
}

export function Notice({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  return <div className={`notice ${kind}`}>{children}</div>;
}

export function EventCard({ event }: { event: Event }) {
  return (
    <article className="card">
      <p className="meta">{formatDate(event.event_date)} · {event.location}</p>
      <h3>{event.title}</h3>
      <p className="muted small">{event.description}</p>
      <div className="row card-footer">
        <span>{event.registered_count} participanți</span>
        <Link to={`/events/${event.id}`}>Vezi detalii →</Link>
      </div>
    </article>
  );
}

export type EventFormValues = {
  title: string;
  description: string;
  location: string;
  event_date: string;
  capacity: string;
};

export function EventForm({
  value,
  onChange,
  onSubmit,
  submitLabel,
  busy,
}: {
  value: EventFormValues;
  onChange: (value: EventFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  busy: boolean;
}) {
  const field = (key: keyof EventFormValues) => ({
    value: value[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange({ ...value, [key]: event.target.value }),
  });

  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="field">Titlu<input {...field('title')} required minLength={3} /></label>
      <label className="field">
        Descriere
        <textarea {...field('description')} rows={3} required minLength={10} />
      </label>
      <label className="field">Locație<input {...field('location')} required minLength={3} /></label>
      <label className="field">
        Data și ora
        <input {...field('event_date')} type="datetime-local" required />
      </label>
      <label className="field">
        Capacitate (opțional)
        <input {...field('capacity')} type="number" min={1} />
      </label>
      <button className="button" disabled={busy}>{submitLabel}</button>
    </form>
  );
}
