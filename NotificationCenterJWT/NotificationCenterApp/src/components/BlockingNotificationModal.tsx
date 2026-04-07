import React, { useState } from 'react';
import { NotificationDetail } from '../types/notificationTypes';
import '../styles/BlockingNotificationModal.css';

export function BlockingNotificationModal({
  notification,
  onResolve,
  onPostpone,
}: {
  notification: NotificationDetail | null;
  onResolve: (note?: string) => Promise<void>;
  onPostpone: (postponedUntilUtc: string, note?: string) => Promise<void>;
}) {
  const [isPostponeOpen, setIsPostponeOpen] = useState(false);

  if (!notification) return null;

  const handlePostpone = async (minutes: number) => {
    const utc = new Date(Date.now() + minutes * 60 * 1000).toISOString();

    await onPostpone(utc, `Postponed ${minutes} minutes from modal`);

    // close modal instantly after action
    setIsPostponeOpen(false);
  };

  return (
    <div className="bn-overlay">
      <div className="bn-modal">
        {/* Header */}
        <div className="bn-header">
          <span className="bn-badge">Critical</span>
          <span className="bn-header-text">Action Required</span>
        </div>

        {/* Title */}
        <h3 className="bn-title">{notification.title}</h3>

        {/* Message */}
        <p className="bn-message">{notification.message}</p>

        {/* Meta */}
        <div className="bn-meta">
          <span className="bn-pill">{notification.notificationType}</span>
          <span className="bn-pill muted">{notification.deliveryStatus}</span>
        </div>

        {/* Actions */}
        <div className="bn-actions">
          <button
            className="bn-btn primary"
            onClick={() => onResolve('Resolved from blocking modal')}
            type="button"
          >
            Resolve
          </button>

          {/* Dropdown */}
          <div className="bn-dropdown">
            <button
              className="bn-btn secondary"
              onClick={() => setIsPostponeOpen((prev) => !prev)}
              type="button"
            >
              Postpone
            </button>

            {isPostponeOpen && (
              <div className="bn-dropdown-menu">
                <button onClick={() => handlePostpone(5)}>5 min</button>
                <button onClick={() => handlePostpone(10)}>10 min</button>
                <button onClick={() => handlePostpone(30)}>30 min</button>
                <button onClick={() => handlePostpone(60)}>1 hour</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}