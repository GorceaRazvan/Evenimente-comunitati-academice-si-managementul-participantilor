import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from './format';
import type { Event } from './types';

export function StatusBadge({ status }: { status: string }) {
  if (status.startsWith('rating-')) {
    return <span className="badge badge-approved">{status.slice(7)}/5</span>;
  }
  const labels: Record<string, string> = {
    confirmed: 'Confirmată',
    cancelled: 'Anulată',
  };
  return <span className={`badge badge-${status}`}>{labels[status] ?? status}</span>;
}

export function Notice({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  return <div className={`notice notice-${kind}`}>{children}</div>;
}

export function EventCard({ event }: { event: Event }) {
  return (
    <article className="card event-card">
      <div className="card-top">
        <span className="tag">{formatDate(event.event_date)}</span>
        <span className="tag tag-muted">{event.location}</span>
      </div>
      <h3>{event.title}</h3>
      <p>{event.description}</p>
      <div className="card-footer">
        <span>
          {event.registered_count} participanți
          {event.capacity ? ` / ${event.capacity} locuri` : ''}
        </span>
        <Link className="button button-small" to={`/events/${event.id}`}>
          Detalii
        </Link>
      </div>
    </article>
  );
}
