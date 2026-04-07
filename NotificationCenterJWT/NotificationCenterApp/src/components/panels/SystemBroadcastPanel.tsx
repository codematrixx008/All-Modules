import React from 'react';
import { NotificationDetail } from '../../types/notificationTypes';

export function SystemBroadcastPanel({ notification, onClose }: { notification: NotificationDetail; onClose: (note?: string) => Promise<void>; }) {
  return (
    <div className="action-panel">
      <h3>{notification.title}</h3>
      <p>{notification.message}</p>
      <button className="primary-button" onClick={() => onClose('Broadcast read')} type="button">Close</button>
    </div>
  );
}
