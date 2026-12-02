import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Notice, PageHeading, StatusBadge } from '../components';
import { errorMessage, formatDate } from '../format';
import type { MyActivity } from '../types';

export function MyActivityPage() {
  const [activity, setActivity] = useState<MyActivity | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setActivity(await api<MyActivity>('/my-activity'));
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function cancel(eventId: number) {
    setBusyId(eventId);
    try {
      await api(`/events/${eventId}/register`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <PageHeading title="Activitatea mea" text="Înscrierile tale la evenimentele academice." />
      {error && <Notice kind="error">{error}</Notice>}
      {!activity ? (
        <p className="muted">Se încarcă datele...</p>
      ) : (
        <article className="card">
          <h2>Înscrieri</h2>
          {activity.registrations.length === 0 ? (
            <p className="muted">Nu ai nicio înscriere.</p>
          ) : (
            activity.registrations.map((item) => (
              <div className="list-row" key={item.id}>
                <div>
                  <Link to={`/events/${item.event_id}`}><strong>{item.event_title}</strong></Link>
                  <p className="muted small">{formatDate(item.event_date)} · {item.location}</p>
                </div>
                <div className="row">
                  <StatusBadge status={item.status} />
                  {item.status === 'confirmed' && (
                    <button
                      className="button ghost small"
                      disabled={busyId === item.id}
                      onClick={() => void cancel(item.event_id)}
                    >
                      Anulează
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </article>
      )}
    </section>
  );
}
