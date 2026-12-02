import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Notice, PageHeading, StatusBadge } from '../components';
import { useAuth } from '../AuthContext';
import { errorMessage, formatDate } from '../format';
import type { Event, MyActivity } from '../types';

export function EventPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const { user } = useAuth();
  const [event, setEvent] = useState<Event | null>(null);
  const [activity, setActivity] = useState<MyActivity | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState({ rating: 5, comment: '' });

  const load = useCallback(async () => {
    if (!Number.isFinite(eventId)) return;
    setError('');
    try {
      const [eventData, activityData] = await Promise.all([
        api<Event>(`/events/${eventId}`),
        user ? api<MyActivity>('/my-activity') : Promise.resolve(null),
      ]);
      setEvent(eventData);
      setActivity(activityData);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [eventId, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const myRegistration = activity?.registrations.find((item) => item.event_id === eventId);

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

  function handleRegistration() {
    void runAction(
      () =>
        api(
          `/events/${eventId}/register`,
          event?.is_registered ? { method: 'DELETE' } : { method: 'POST' },
        ),
      event?.is_registered ? 'Înscrierea a fost anulată.' : 'Înscrierea a fost salvată.',
    );
  }

  function handleFeedback(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    void runAction(
      () =>
        api(`/events/${eventId}/feedback`, {
          method: 'POST',
          body: JSON.stringify(feedback),
        }),
      'Feedbackul a fost salvat.',
    ).then(() => setFeedback({ rating: 5, comment: '' }));
  }

  if (!event) {
    return <p className="muted">{error || 'Se încarcă evenimentul...'}</p>;
  }

  return (
    <section>
      <Link className="small" to="/">← Evenimente</Link>
      <p className="meta">{formatDate(event.event_date)} · {event.location}</p>
      <PageHeading title={event.title} text={event.description} />
      <p className="muted small">
        Organizator: {event.organizer_name} · {event.registered_count} participanți
        {event.capacity ? ` din ${event.capacity} locuri` : ''}
      </p>

      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}

      {user?.role === 'organizer' && user.id === event.organizer_id && (
        <Notice kind="info">
          Acest eveniment îți aparține.{' '}
          <Link to={`/organizer?event=${event.id}`}>Deschide panoul organizatorului →</Link>
        </Notice>
      )}

      <div className="split">
        <article className="card">
          <h2>Detalii</h2>
          <p><strong>Data:</strong> {formatDate(event.event_date)}</p>
          <p><strong>Locație:</strong> {event.location}</p>
          <p><strong>Organizator:</strong> {event.organizer_name}</p>
          <p className="muted">
            {event.capacity ? `Capacitate: ${event.capacity} locuri.` : 'Fără limită de locuri.'}
          </p>
        </article>

        <aside className="card">
          <h2>Participare</h2>
          {!user ? (
            <p className="muted"><Link to="/login">Autentifică-te</Link> pentru a te înscrie.</p>
          ) : (
            <>
              <div className="row">
                <span className="small">
                  {myRegistration ? <StatusBadge status={myRegistration.status} /> : 'Nu ești înscris.'}
                </span>
                <button className="button small" onClick={handleRegistration} disabled={busy}>
                  {event.is_registered ? 'Anulează' : 'Înscrie-mă'}
                </button>
              </div>

              {event.is_registered && (
                myRegistration?.has_feedback ? (
                  <p className="muted small">Ai completat deja feedbackul. Mulțumim!</p>
                ) : (
                  <form className="form" onSubmit={handleFeedback}>
                    <h3>Feedback</h3>
                    <label className="field">
                      Notă (1-5)
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={feedback.rating}
                        onChange={(e) => setFeedback({ ...feedback, rating: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      Comentariu
                      <textarea
                        value={feedback.comment}
                        onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                        rows={3}
                      />
                    </label>
                    <button className="button small" disabled={busy} type="submit">Trimite</button>
                  </form>
                )
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
