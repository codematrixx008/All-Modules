import React from 'react';
import { NotificationDetail } from '../types/notificationTypes';
import { AcknowledgementOnlyPanel } from './panels/AcknowledgementOnlyPanel';
import { MarginReviewPanel } from './panels/MarginReviewPanel';
import { SystemBroadcastPanel } from './panels/SystemBroadcastPanel';
import './NotificationActionCenter.css';

import * as FileIcon from 'react-icons/fi';

const FiX = FileIcon.FiX as unknown as React.FC;
const FiClock = FileIcon.FiClock as unknown as React.FC;
const FiCheckCircle = FileIcon.FiCheckCircle as unknown as React.FC;
const FiAlertCircle = FileIcon.FiAlertCircle as unknown as React.FC;

export function NotificationActionCenter({
  notification,
  onDismiss,
  onClose,
  onResolve,
  onPostpone,
  onGenericAction,
}: {
  notification: NotificationDetail | null;
  onDismiss: () => void;
  onClose: (note?: string) => Promise<void>;
  onResolve: (note?: string) => Promise<void>;
  onPostpone: (postponedUntilUtc: string, note?: string) => Promise<void>;
  onGenericAction: (
    actionCode: string,
    note?: string,
    payloadJson?: string
  ) => Promise<void>;
}) {
  if (!notification) return null;

  const isCritical =
    notification.notificationType === 'CriticalL1' ||
    notification.notificationType === 'CriticalL2' ||
    notification.notificationType === 'CriticalL3';

  let panel: React.ReactNode;

  switch (notification.actionComponentType) {
    case 'MarginReview':
      panel = (
        <MarginReviewPanel
          notification={notification}
          onGenericAction={async (actionCode, note, payloadJson) => {
            await onGenericAction(actionCode, note, payloadJson);
            onDismiss();
          }}
          onResolve={async (note) => {
            await onResolve(note);
            onDismiss();
          }}
          onPostpone={async (postponedUntilUtc, note) => {
            await onPostpone(postponedUntilUtc, note);
            onDismiss();
          }}
        />
      );
      break;

    case 'SystemBroadcast':
      panel = (
        <SystemBroadcastPanel
          notification={notification}
          onClose={async (note) => {
            await onClose(note);
            onDismiss();
          }}
        />
      );
      break;

    case 'AcknowledgementOnly':
    default:
      panel = (
        <AcknowledgementOnlyPanel
          notification={notification}
          onClose={async (note) => {
            await onClose(note);
            onDismiss();
          }}
          onResolve={async (note) => {
            await onResolve(note);
            onDismiss();
          }}
          onPostpone={async (postponedUntilUtc, note) => {
            await onPostpone(postponedUntilUtc, note);
            onDismiss();
          }}
        />
      );
      break;
  }

  return (
    <div
      className="action-center-overlay"
      onClick={!isCritical ? onDismiss : undefined}
    >
      <div
        className="action-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="action-center-header">
          <div className="action-center-header-left">
            <div className="action-center-header-content">
              <h2>Notification Action Center</h2>

              <div className="action-center-subtitle-row">
                <span className="action-type-pill">
                  <FiAlertCircle />
                  {notification.notificationType}
                </span>

                <span className="action-status-pill">
                  <FiCheckCircle />
                  {notification.deliveryStatus}
                </span>

                <span className="action-time-pill">
                  <FiClock />
                  {new Date(notification.createdUtc).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {!isCritical && (
            <button
              className="action-center-close-btn"
              onClick={onDismiss}
              type="button"
            >
              <FiX />
            </button>
          )}
        </div>

        <div className="action-center-body">
          <div className="action-center-panel-wrapper">
            {panel}
          </div>
        </div>
      </div>
    </div>
  );
}