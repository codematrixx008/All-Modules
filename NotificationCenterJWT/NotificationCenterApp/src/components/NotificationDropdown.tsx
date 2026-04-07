import React from 'react';
import {
  Bell,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Archive,
  ChevronRight,
} from 'lucide-react';
import { NotificationBucket, NotificationListItem } from '../types/notificationTypes';
import './NotificationDropdown.css';

const buckets: NotificationBucket[] = ['Inbox', 'NeedsAction', 'Postponed', 'History'];

const bucketIcons: Record<NotificationBucket, React.ReactNode> = {
  Inbox: <Bell size={15} />,
  NeedsAction: <AlertCircle size={15} />,
  Postponed: <Clock3 size={15} />,
  History: <Archive size={15} />,
};

export function NotificationDropdown({
  selectedBucket,
  notifications,
  onBucketChange,
  onOpenNotification,
}: {
  selectedBucket: NotificationBucket;
  notifications: NotificationListItem[];
  onBucketChange: (bucket: NotificationBucket) => void;
  onOpenNotification: (notificationRecipientId: number) => void;
}) {
  return (
    <div className="notification-dropdown">
      <div className="notification-dropdown-arrow" />

      <div className="notification-dropdown-header">
        <div className="notification-header-left">
          {/* <div className="notification-header-icon">
            <Bell size={18} />
          </div> */}
          <div>
            <h3>Notifications</h3>
            {/* <p>Stay updated with your latest alerts</p> */}
          </div>
        </div>

        <div className="notification-count-badge">
          {notifications.length}
        </div>
      </div>

      <div className="notification-tabs">
        {buckets.map((bucket) => (
          <button
            key={bucket}
            type="button"
            className={`tab-button ${selectedBucket === bucket ? 'active' : ''}`}
            onClick={() => onBucketChange(bucket)}
          >
            <span className="tab-icon">{bucketIcons[bucket]}</span>
            <span className="tab-label">{bucket}</span>
          </button>
        ))}
      </div>

      <div className="notification-list">
        {notifications.length === 0 && (
          <div className="notification-empty">
            <div className="notification-empty-icon">
              <Bell size={28} />
            </div>
            <h4>No Notifications</h4>
            <p>There are no notifications available in this bucket.</p>
          </div>
        )}

        {notifications.map((item) => (
          <button
            key={item.notificationRecipientId}
            type="button"
            className={`notification-list-item severity-${item.notificationType.toLowerCase()}`}
            onClick={() => onOpenNotification(item.notificationRecipientId)}
          >
            <div className="notification-item-accent" />

            <div className="notification-list-item-top">
              <div className="notification-pill-group">
                <span className={`severity-pill severity-${item.notificationType.toLowerCase()}`}>
                  {item.notificationType}
                </span>

                <span className="status-pill">
                  <CheckCircle2 size={12} />
                  {item.deliveryStatus}
                </span>
              </div>

              <ChevronRight size={16} className="notification-arrow-icon" />
            </div>

            <div className="notification-title">{item.title}</div>

            <div className="notification-message">{item.message}</div>

            <div className="notification-meta">
              <span className="notification-date">
                {new Date(item.createdUtc).toLocaleString()}
              </span>

              {item.isBlocking && (
                <span className="blocking-pill">Blocking</span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}