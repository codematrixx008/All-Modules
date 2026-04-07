
import React from 'react';
import './NotificationBell.css';
import { NotificationSummary } from '../types/notificationTypes';

export function NotificationBell({
  summary,
  className,
  isDropdownOpen,
  onToggle,
}: {
  summary: NotificationSummary;
  className?: string;
  isDropdownOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      className={`notification-bell ${isDropdownOpen ? 'active' : ''} ${className || ''}`}
      onClick={onToggle}
      type="button"
      aria-label="Open notifications"
      aria-expanded={isDropdownOpen}
    >
      <span className="bell-wrapper">
        <span className="bell-icon" role="img" aria-hidden="true">
          🔔
        </span>

        {summary.unreadCount > 0 && (
          <span className="bell-badge">
            {summary.unreadCount > 99 ? '99+' : summary.unreadCount}
          </span>
        )}
      </span>

     
    </button>
  );
}