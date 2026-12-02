import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Notice, StatusBadge } from '../components';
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
      <Link className="back-link" to="/">
        ← Înapoi la evenimente
      </Link>
      <div className="detail-header">
        <div>
          <p className="eyebrow">{formatDate(event.event_date)} · {event.location}</p>
          <h1>{event.title}</h1>
          <p className="lead">{event.description}</p>
          <p className="muted">Organizator: {event.organizer_name}</p>
        </div>
        <div className="stat-box">
          <strong>{event.registered_count}</strong>
          <span>participanți confirmați</span>
          {event.capacity && <small> din {event.capacity} locuri</small>}
        </div>
      </div>

      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}

      {user?.role === 'organizer' && user.id === event.organizer_id && (
        <Notice kind="info">
          Acest eveniment îți aparține.{' '}
          <Link to={`/organizer?event=${event.id}`}>Deschide panoul organizatorului →</Link>
        </Notice>
      )}

      <div className="detail-grid">
        <article className="card">
          <h2>Despre eveniment</h2>
          <p>
            Evenimentul este organizat de <strong>{event.organizer_name}</strong> și are loc pe{' '}
            <strong>{formatDate(event.event_date)}</strong> la <strong>{event.location}</strong>.
          </p>
          <p className="muted">
            {event.capacity
              ? `Capacitate: ${event.capacity} locuri.`
              : 'Fără limită de locuri.'}
          </p>
          <p className="muted small">
            Aceasta este o versiune beta. Agenda detaliată și diplomele nu sunt încă disponibile.
          </p>
        </article>

        <aside className="side-panel">
          <h2>Participare</h2>
          {!user ? (
            <p>
              <Link to="/login">Autentifică-te</Link> pentru a te înscrie la acest eveniment.
            </p>
          ) : (
            <>
              <div className="row-between">
                <div>
                  <strong>Înscriere participant</strong>
                  <p className="muted">
                    {myRegistration ? <StatusBadge status={myRegistration.status} /> : 'Nu ești încă înscris.'}
                  </p>
                </div>
                <button className="button button-small" onClick={handleRegistration} disabled={busy}>
                  {event.is_registered ? 'Anulează' : 'Înscrie-mă'}
                </button>
              </div>

              {event.is_registered && (
                <div className="feedback-box">
                  {myRegistration?.has_feedback ? (
                    <p className="muted small">Ai completat deja feedbackul. Mulțumim!</p>
                  ) : (
                    <form className="form compact" onSubmit={handleFeedback}>
                      <h3>Feedback</h3>
                      <label>
                        Notă (1-5)
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={feedback.rating}
                          onChange={(e) =>
                            setFeedback({ ...feedback, rating: Number(e.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Comentariu
                        <textarea
                          value={feedback.comment}
                          onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                          rows={3}
                        />
                      </label>
                      <button className="button button-small" disabled={busy} type="submit">
                        Trimite feedback
                      </button>
                    </form>
                  )}
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
