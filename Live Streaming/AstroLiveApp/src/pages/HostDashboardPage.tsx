import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { AstrologerProfile } from '../types/models';

export default function HostDashboardPage() {
  const navigate = useNavigate();
  const [astrologers, setAstrologers] = useState<AstrologerProfile[]>([]);
  const [astrologerId, setAstrologerId] = useState(1);
  const [title, setTitle] = useState('Today Horoscope Live');
  const [description, setDescription] = useState('Join for live predictions and audience Q&A.');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void api.getAstrologers()
      .then((data) => setAstrologers(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load astrologers'));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const live = await api.startLive({ astrologerId, title, description });
      sessionStorage.setItem(`host-live-${live.liveSessionId}`, JSON.stringify(live));
      const astrologer = astrologers.find((x) => x.id === astrologerId);
      const hostName = astrologer?.displayName ?? `Astrologer ${astrologerId}`;
      navigate(`/live/${live.liveSessionId}?role=host&name=${encodeURIComponent(hostName)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start live');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card form-card">
      <h2>Start astrologer live</h2>
      <form onSubmit={onSubmit} className="form-stack">
        <label>
          Astrologer
          <select value={astrologerId} onChange={(e) => setAstrologerId(Number(e.target.value))}>
            {astrologers.map((a) => (
              <option key={a.id} value={a.id}>{a.displayName} — {a.expertise}</option>
            ))}
          </select>
        </label>

        <label>
          Live title
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>

        <label>
          Description
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>

        {error && <div className="error-box">{error}</div>}
        <button className="button" type="submit" disabled={loading}>{loading ? 'Starting...' : 'Start live'}</button>
      </form>
    </div>
  );
}
