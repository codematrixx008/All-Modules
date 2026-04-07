import React, { useState } from 'react';
import { NotificationDetail } from '../../types/notificationTypes';

export function AcknowledgementOnlyPanel({
  notification,
  onClose,
  onResolve,
  onPostpone,
}: {
  notification: NotificationDetail;
  onClose: (note?: string) => Promise<void>;
  onResolve: (note?: string) => Promise<void>;
  onPostpone: (postponedUntilUtc: string, note?: string) => Promise<void>;
}) {
  const [note, setNote] = useState('');

  const isCritical =
    notification.notificationType === 'CriticalL1' ||
    notification.notificationType === 'CriticalL2' ||
    notification.notificationType === 'CriticalL3';

  return (
    <div className="action-panel">
      <h3>{notification.title}</h3>
      <p>{notification.message}</p>

      <label className="field-label">Note</label>

      <textarea
        className="text-input"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={4}
      />

      <div className="action-row">
        <button
          className="primary-button"
          onClick={() => onResolve(note)}
          type="button"
        >
          Acknowledge / Resolve
        </button>

        {!isCritical && (
          <button
            className="secondary-button"
            onClick={() => onClose(note)}
            type="button"
          >
            Close
          </button>
        )}

        <button
          className="secondary-button"
          onClick={() =>
            onPostpone(
              new Date(Date.now() + 60 * 60 * 1000).toISOString(),
              note
            )
          }
          type="button"
        >
          Postpone 1 Hour
        </button>
      </div>
    </div>
  );
}