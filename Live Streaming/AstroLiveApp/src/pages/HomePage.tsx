import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { LiveSession } from '../types/models';
import LiveCard from '../components/LiveCard';

export default function HomePage() {
  const [lives, setLives] = useState<LiveSession[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await api.getActiveLives();
        if (!ignore) {
          setLives(data);
          setError('');
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Failed to load live sessions');
        }
      }
    };

    void load();
    const timer = window.setInterval(load, 3000);
    return () => {
      ignore = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div>
      <div className="page-title-row">
        <div>
          <h2>Live astrologers</h2>
          <p className="muted">Anonymous users can browse all active astrologers and join any live as a guest.</p>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      {lives.length === 0 ? (
        <div className="card">
          <p>No astrologer is live right now.</p>
        </div>
      ) : (
        <div className="grid-2">
          {lives.map((live) => (
            <LiveCard key={live.id} live={live} />
          ))}
        </div>
      )}
    </div>
  );
}
