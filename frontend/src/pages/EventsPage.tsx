import { useEffect, useState } from 'react';
import { api } from '../api';
import { EventCard, Notice } from '../components';
import { errorMessage } from '../format';
import type { Event } from '../types';

export function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(false);

  useEffect(() => {
    let active = true;
    api<Event[]>(`/events${upcomingOnly ? '?upcoming=true' : ''}`)
      .then((data) => {
        if (active) setEvents(data);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [upcomingOnly]);

  const filtered = events.filter((event) =>
    `${event.title} ${event.location}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <section>
      <div className="hero">
        <p className="eyebrow">Comunitatea academică din Timișoara</p>
        <h1>Descoperă evenimentele care te privesc</h1>
        <p>
          Descoperă evenimentele academice din Timișoara, înscrie-te ca participant și lasă
          feedback după fiecare activitate.
        </p>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Caută după titlu sau locație"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="checkbox">
          <input
            type="checkbox"
            checked={upcomingOnly}
            onChange={(event) => setUpcomingOnly(event.target.checked)}
          />
          Doar evenimente viitoare
        </label>
      </div>

      {error && <Notice kind="error">{error}</Notice>}
      {loading ? (
        <p className="muted">Se încarcă evenimentele...</p>
      ) : filtered.length === 0 ? (
        <p className="muted">Nu există evenimente care să corespundă căutării.</p>
      ) : (
        <div className="grid">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}
