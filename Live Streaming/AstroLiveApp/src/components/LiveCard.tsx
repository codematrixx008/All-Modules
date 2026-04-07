import { Link } from 'react-router-dom';
import type { LiveSession } from '../types/models';

export default function LiveCard({ live }: { live: LiveSession }) {
return (
  <div className="live-pro-card custom-live-card">

    {/* LIVE BADGE */}
    <div className="live-top">
      <span className="live-dot"></span>
      <span className="live-text">LIVE</span>
    </div>

    {/* HEADER */}
    <div >

      {/* AVATAR WITH ANIMATION */}
      <div className="avatar-wrapper">
        <img
          className="live-avatar"
          src={live.astrologer.avatarUrl}
          alt={live.astrologer.displayName}
        />
        <span className="avatar-pulse"></span>
      </div>

      <div className="live-info">
        <h3>{live.astrologer.displayName}</h3>
        <p className="expertise">{live.astrologer.expertise}</p>
        <p className="muted small-text">
          {live.astrologer.bioShort}
        </p>
      </div>
    </div>

    {/* META */}
    <div className="live-meta">
      <span>👁 {live.viewerCount} watching</span>
      <span>⭐ 4.8</span>
      <span>🎥 Live</span>
    </div>

    {/* BUTTON */}
    <div className="live-actions">
      <Link
        className="join-btn"
        to={`/live/${live.id}?role=viewer&name=${encodeURIComponent('Guest Viewer')}`}
      >
        🔥 Join Live
      </Link>
    </div>

  </div>
);
}


