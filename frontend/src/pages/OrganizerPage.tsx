import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { EventForm, Notice, PageHeading, StatusBadge } from '../components';
import { errorMessage, formatDate } from '../format';
import type { Feedback, MyActivity } from '../types';

function defaultDateTime(): string {
  const date = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

const emptyEvent = {
  title: '',
  description: '',
  location: '',
  event_date: defaultDateTime(),
  capacity: '',
};

export function OrganizerPage() {
  const [params, setParams] = useSearchParams();
  const [activity, setActivity] = useState<MyActivity | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [newEvent, setNewEvent] = useState(emptyEvent);
  const [editEvent, setEditEvent] = useState(emptyEvent);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const events = activity?.organized_events ?? [];
  const selectedId = Number(params.get('event')) || events[0]?.id || 0;
  const selectedEvent = events.find((event) => event.id === selectedId) ?? null;

  const load = useCallback(async () => {
    try {
      const data = await api<MyActivity>('/my-activity');
      setActivity(data);
      const id = Number(params.get('event')) || data.organized_events[0]?.id || 0;
      setFeedbacks(id ? await api<Feedback[]>(`/events/${id}/feedback`) : []);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [params]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!selectedEvent) return;
    setEditEvent({
      title: selectedEvent.title,
      description: selectedEvent.description,
      location: selectedEvent.location,
      event_date: new Date(selectedEvent.event_date).toISOString().slice(0, 16),
      capacity: selectedEvent.capacity ? String(selectedEvent.capacity) : '',
    });
  }, [selectedEvent?.id]);

  async function runAction(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    void runAction(
      () =>
        api('/events', {
          method: 'POST',
          body: JSON.stringify({
            ...newEvent,
            event_date: new Date(newEvent.event_date).toISOString(),
            capacity: newEvent.capacity ? Number(newEvent.capacity) : null,
          }),
        }),
      'Evenimentul a fost creat.',
    ).then(() => setNewEvent(emptyEvent));
  }

  function handleUpdate(event: FormEvent) {
    event.preventDefault();
    if (!selectedEvent) return;
    void runAction(
      () =>
        api(`/events/${selectedEvent.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            ...editEvent,
            event_date: new Date(editEvent.event_date).toISOString(),
            capacity: editEvent.capacity ? Number(editEvent.capacity) : null,
          }),
        }),
      'Evenimentul a fost actualizat.',
    );
  }

  const averageRating = feedbacks.length
    ? (feedbacks.reduce((sum, item) => sum + item.rating, 0) / feedbacks.length).toFixed(1)
    : '—';

  return (
    <section>
      <PageHeading
        title="Panoul organizatorului"
        text="Creează evenimente, actualizează detalii și urmărește feedbackul primit."
      />
      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}

      <div className="split">
        <div className="stack">
          <article className="card">
            <h2>Evenimentele mele</h2>
            {events.length > 0 && (
              <div className="chips">
                {events.map((event) => (
                  <button
                    key={event.id}
                    className={event.id === selectedId ? 'chip active' : 'chip'}
                    onClick={() => setParams({ event: String(event.id) })}
                  >
                    {event.title}
                  </button>
                ))}
              </div>
            )}

            {!selectedEvent ? (
              <p className="muted">Creează primul eveniment pentru a începe.</p>
            ) : (
              <>
                <hr />
                <h3>{selectedEvent.title}</h3>
                <p className="muted small">
                  {formatDate(selectedEvent.event_date)} · {selectedEvent.location} ·{' '}
                  {selectedEvent.registered_count} participanți
                </p>
                <EventForm
                  value={editEvent}
                  onChange={setEditEvent}
                  onSubmit={handleUpdate}
                  submitLabel="Salvează modificările"
                  busy={busy}
                />
              </>
            )}
          </article>

          {selectedEvent && (
            <article className="card">
              <h2>Feedback ({feedbacks.length})</h2>
              <p className="muted small">
                Notă medie: <strong>{averageRating}</strong> / 5
              </p>
              {feedbacks.length === 0 ? (
                <p className="muted">Nu există feedback pentru acest eveniment.</p>
              ) : (
                feedbacks.map((item) => (
                  <div className="list-row" key={item.id}>
                    <div>
                      <strong>{item.user_name}</strong>
                      <p className="muted small">{item.comment ?? 'Fără comentariu'}</p>
                    </div>
                    <StatusBadge status={`rating-${item.rating}`} />
                  </div>
                ))
              )}
            </article>
          )}
        </div>

        <aside className="card">
          <h2>Creează eveniment</h2>
          <EventForm
            value={newEvent}
            onChange={setNewEvent}
            onSubmit={handleCreate}
            submitLabel="Publică evenimentul"
            busy={busy}
          />
        </aside>
      </div>
    </section>
  );
}
