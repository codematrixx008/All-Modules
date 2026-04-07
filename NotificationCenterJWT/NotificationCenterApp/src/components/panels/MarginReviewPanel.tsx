import React, { useMemo, useState } from 'react';
import { NotificationDetail } from '../../types/notificationTypes';

export function MarginReviewPanel({ notification, onGenericAction, onResolve, onPostpone }: {
  notification: NotificationDetail;
  onGenericAction: (actionCode: string, note?: string, payloadJson?: string) => Promise<void>;
  onResolve: (note?: string) => Promise<void>;
  onPostpone: (postponedUntilUtc: string, note?: string) => Promise<void>;
}) {
  const [note, setNote] = useState('');
  const payload = useMemo(() => {
    try { return notification.payloadJson ? JSON.parse(notification.payloadJson) : {}; }
    catch { return {}; }
  }, [notification.payloadJson]);

  return (
    <div className="action-panel">
      <h3>Margin Review</h3>
      <p>{notification.message}</p>
      <div className="json-preview"><pre>{JSON.stringify(payload, null, 2)}</pre></div>
      <label className="field-label">Review note</label>
      <textarea className="text-input" value={note} onChange={(e) => setNote(e.target.value)} rows={4} />
      <div className="action-row">
        <button className="primary-button" onClick={() => onGenericAction('Approved', note, JSON.stringify({ approved: true }))} type="button">Approve</button>
        <button className="secondary-button" onClick={() => onGenericAction('Rejected', note, JSON.stringify({ approved: false }))} type="button">Reject</button>
        <button className="primary-button" onClick={() => onResolve(note)} type="button">Mark Resolved</button>
        <button className="secondary-button" onClick={() => onPostpone(new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), note)} type="button">Postpone 2 Hours</button>
      </div>
    </div>
  );
}
