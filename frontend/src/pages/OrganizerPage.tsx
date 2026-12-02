import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { Notice, StatusBadge } from '../components';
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
  const [editing, setEditing] = useState(false);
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
    setEditing(false);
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
      <div className="page-heading">
        <p className="eyebrow">Panou de management · beta</p>
        <h1>Organizator evenimente</h1>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}

      <div className="organizer-layout">
        <div className="organizer-main">
          <article className="card">
            <div className="row-between">
              <h2>Evenimentele mele</h2>
              <div className="event-switcher">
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
            </div>

            {!selectedEvent ? (
              <p className="muted">Creează primul eveniment pentru a începe.</p>
            ) : (
              <>
                <h3>{selectedEvent.title}</h3>
                <p className="muted">
                  {formatDate(selectedEvent.event_date)} · {selectedEvent.location} ·{' '}
                  {selectedEvent.registered_count} participanți
                </p>
                <button className="button button-ghost button-small" onClick={() => setEditing(!editing)}>
                  {editing ? 'Ascunde formularul' : 'Editează evenimentul'}
                </button>
                {editing && (
                  <form className="form compact" onSubmit={handleUpdate}>
                    <label>
                      Titlu
                      <input value={editEvent.title} onChange={(e) => setEditEvent({ ...editEvent, title: e.target.value })} required />
                    </label>
                    <label>
                      Descriere
                      <textarea
                        value={editEvent.description}
                        onChange={(e) => setEditEvent({ ...editEvent, description: e.target.value })}
                        rows={3}
                        required
                      />
                    </label>
                    <label>
                      Locație
                      <input value={editEvent.location} onChange={(e) => setEditEvent({ ...editEvent, location: e.target.value })} required />
                    </label>
                    <label>
                      Data și ora
                      <input
                        type="datetime-local"
                        value={editEvent.event_date}
                        onChange={(e) => setEditEvent({ ...editEvent, event_date: e.target.value })}
                        required
                      />
                    </label>
                    <label>
                      Capacitate
                      <input
                        type="number"
                        min={1}
                        value={editEvent.capacity}
                        onChange={(e) => setEditEvent({ ...editEvent, capacity: e.target.value })}
                      />
                    </label>
                    <button className="button button-small" disabled={busy} type="submit">
                      Salvează modificările
                    </button>
                  </form>
                )}
              </>
            )}
          </article>

          {selectedEvent && (
            <article className="card">
              <h2>Feedback ({feedbacks.length})</h2>
              <p className="muted">Notă medie: <strong>{averageRating}</strong> / 5</p>
              {feedbacks.length === 0 && (
                <p className="muted">Nu există feedback pentru acest eveniment.</p>
              )}
              {feedbacks.map((item) => (
                <div className="activity-row" key={item.id}>
                  <div>
                    <strong>{item.user_name}</strong>
                    <p>{item.comment ?? 'Fără comentariu'}</p>
                  </div>
                  <StatusBadge status={`rating-${item.rating}`} />
                </div>
              ))}
            </article>
          )}
        </div>

        <aside className="side-panel">
          <h2>Creează eveniment</h2>
          <form className="form compact" onSubmit={handleCreate}>
            <label>
              Titlu
              <input value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} required minLength={3} />
            </label>
            <label>
              Descriere
              <textarea
                value={newEvent.description}
                onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                rows={3}
                required
                minLength={10}
              />
            </label>
            <label>
              Locație
              <input value={newEvent.location} onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })} required minLength={3} />
            </label>
            <label>
              Data și ora
              <input
                type="datetime-local"
                value={newEvent.event_date}
                onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
                required
              />
            </label>
            <label>
              Capacitate (opțional)
              <input
                type="number"
                min={1}
                value={newEvent.capacity}
                onChange={(e) => setNewEvent({ ...newEvent, capacity: e.target.value })}
              />
            </label>
            <button className="button button-wide" disabled={busy} type="submit">
              Publică evenimentul
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
