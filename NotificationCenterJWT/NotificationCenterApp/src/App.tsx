import React, { useCallback, useMemo, useState } from 'react';
import { NotificationActionCenter } from './components/NotificationActionCenter';
import { NotificationBell } from './components/NotificationBell';
import { NotificationDropdown } from './components/NotificationDropdown';
import { BlockingNotificationModal } from './components/BlockingNotificationModal';
import { AdminNotificationPublisher } from './components/AdminNotificationPublisher';
import { LoginPanel } from './components/LoginPanel';
import { useNotificationHub } from './hooks/useNotificationHub';
import { useNotifications } from './hooks/useNotifications';
import { useAuthSession } from './hooks/useAuthSession';
import { useWebPush } from './hooks/useWebPush';

function App() {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { user, accessToken, isAuthenticated, login, logout } = useAuthSession();

  const {
    summary,
    list,
    selectedBucket,
    selectedNotification,
    blockingNotification,
    isLoading,
    uiState,
    setSelectedNotification,
    refreshAll,
    refreshBucket,
    openNotification,
    closeSelectedNotification,
    postponeSelectedNotification,
    resolveSelectedNotification,
    runSelectedGenericAction,
    resolveBlockingNotification,
    postponeBlockingNotification,
  } = useNotifications(accessToken);

  const handleHubRefresh = useCallback(() => {
    refreshAll().catch(console.error);
  }, [refreshAll]);

  const { isConnected } = useNotificationHub({
    accessToken,
    onRefreshRequested: handleHubRefresh,
  });

  const {
    isSupported: isWebPushSupported,
    permission: webPushPermission,
    isSubscribed: isWebPushSubscribed,
    isBusy: isWebPushBusy,
    errorMessage: webPushErrorMessage,
    statusText: webPushStatusText,
    enableNotifications,
    disableNotifications,
    detachSubscription,
  } = useWebPush(accessToken);

  const isAdmin = useMemo(
    () => user?.roleNames?.some((roleName) => roleName.toLowerCase() === 'admin') ?? false,
    [user]
  );

  if (!isAuthenticated || !user) {
    return <LoginPanel onLoggedIn={login} />;
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-section">
          <div>
            <h1 className="brand-title">Notification Center</h1>
            <p className="brand-subtitle">JWT-authenticated live alerts and Windows/browser push notifications</p>
          </div>
        </div>

        <div className="nav-right-section">
          <div className="notification-area">
            <NotificationBell
              summary={summary}
              className={uiState.bellClassName}
              isDropdownOpen={isDropdownOpen}
              onToggle={() => setIsDropdownOpen((prev) => !prev)}
            />

            {isDropdownOpen && (
              <div className="dropdown-wrapper">
                <NotificationDropdown
                  selectedBucket={selectedBucket}
                  notifications={list}
                  onBucketChange={(bucket) => {
                    refreshBucket(bucket).catch(console.error);
                  }}
                  onOpenNotification={(notificationRecipientId) => {
                    openNotification(notificationRecipientId).catch(console.error);
                    setIsDropdownOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          <div className="connection-state-card">
            <span>{isConnected ? 'Connection' : 'Connection'}</span> <span className={isConnected ? 'status-dot online' : 'status-dot offline'} />
          </div>

          <button
            className="secondary-button"
            type="button"
            onClick={async () => {
              await detachSubscription();
              logout();
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="page-content">
        <section className="hero-card">
          <div className="hero-top-row">
            <div>
              <span className="hero-badge">Dashboard</span>
              <h3>Notification Overview</h3>
              <p>
                This session is authenticated with JWT. Keep the site open for instant SignalR updates, or enable
                system notifications once and continue receiving browser/Windows notifications outside the tab.
              </p>
            </div>

            <div className="active-user-card">
              <div className="user-avatar">
                {user.displayName?.charAt(0)}
              </div>
              <div>
                <div className="user-name">{user.displayName}</div>
                <div className="user-role">
                  @{user.userName} • ID: {user.userId} • {(user.roleNames ?? []).join(', ')}
                </div>
              </div>
            </div>
          </div>

          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-label">Visible Notifications</div>
              <div className="summary-value">{summary.totalVisibleCount}</div>
            </div>

            <div className="summary-card unread-card">
              <div className="summary-label">Unread</div>
              <div className="summary-value">{summary.unreadCount}</div>
            </div>

            <div className="summary-card action-card">
              <div className="summary-label">Needs Action</div>
              <div className="summary-value">{summary.needsActionCount}</div>
            </div>

            <div className="summary-card postponed-card">
              <div className="summary-label">Postponed</div>
              <div className="summary-value">{summary.postponedCount}</div>
            </div>
          </div>

          {isLoading && (
            <div className="loading-banner">
              <span className="loading-spinner" />
              Refreshing notifications...
            </div>
          )}

          <section className="webpush-panel">
            <div>
              <div className="summary-label">System notifications</div>
              <div className="webpush-title">
                {isWebPushSubscribed ? 'Enabled for this browser' : 'Not enabled yet'}
              </div>
              <div className="webpush-status">{webPushStatusText}</div>
              {webPushErrorMessage && <div className="webpush-error">{webPushErrorMessage}</div>}
              <div className="helper-text top-gap-sm">
                Permission: <strong>{webPushPermission}</strong> • Support: <strong>{isWebPushSupported ? 'Yes' : 'No'}</strong>
              </div>
            </div>

            <div className="button-row">
              {isWebPushSupported && webPushPermission !== 'granted' && (
                <button
                  className="primary-button"
                  type="button"
                  disabled={isWebPushBusy}
                  onClick={() => {
                    enableNotifications().catch(console.error);
                  }}
                >
                  {isWebPushBusy ? 'Enabling...' : 'Enable System Notifications'}
                </button>
              )}

              {isWebPushSupported && webPushPermission === 'granted' && !isWebPushSubscribed && (
                <button
                  className="primary-button"
                  type="button"
                  disabled={isWebPushBusy}
                  onClick={() => {
                    enableNotifications().catch(console.error);
                  }}
                >
                  {isWebPushBusy ? 'Connecting...' : 'Connect Push Subscription'}
                </button>
              )}

              {isWebPushSupported && webPushPermission === 'granted' && isWebPushSubscribed && (
                <button
                  className="secondary-button"
                  type="button"
                  disabled={isWebPushBusy}
                  onClick={() => {
                    disableNotifications().catch(console.error);
                  }}
                >
                  {isWebPushBusy ? 'Disabling...' : 'Disable System Notifications'}
                </button>
              )}
            </div>
          </section>

          <div className="button-row top-gap-md">
            <button
              className="primary-button"
              type="button"
              onClick={() => refreshAll().catch(console.error)}
            >
              Refresh Dashboard
            </button>

            <button
              className="secondary-button"
              type="button"
              onClick={() => setSelectedNotification(blockingNotification)}
            >
              Open Blocking Item
            </button>
          </div>
        </section>

        <section className="content-grid" style={{ marginBottom: 20 }}>
          <div className="content-card">
            <div className="section-header">
              <h3>Current Session</h3>
              <span>Authenticated user context</span>
            </div>

            <section className="hero-card demo-session-card">
              <div className="demo-session-grid">
                <div className="preview-detail-card full-height">
                  <div className="summary-label">User</div>
                  <div className="preview-detail-value">{user.displayName} (@{user.userName})</div>
                </div>
                <div className="preview-detail-card full-height">
                  <div className="summary-label">Roles</div>
                  <div className="selected-chip-wrap top-gap-sm">
                    {user.roleNames.map((roleName) => (
                      <span key={roleName} className="mini-tag filled">{roleName}</span>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="content-card full-width-card">
            <div className="section-header">
              <h3>Admin Notification Publisher</h3>
              <span>{isAdmin ? 'Create and send notifications instantly' : 'Available to Admin role only'}</span>
            </div>

            {isAdmin ? (
              <AdminNotificationPublisher
                accessToken={accessToken}
                onPublished={async () => {
                  await refreshAll();
                }}
              />
            ) : (
              <section className="hero-card admin-publisher-card">
                <div className="preview-detail-card">
                  <div className="summary-label">Access restricted</div>
                  <div className="preview-detail-value">
                    This signed-in user does not have the Admin role, so publishing endpoints are blocked by the API.
                  </div>
                </div>
              </section>
            )}
          </div>
        </section>
      </main>

      <NotificationActionCenter
        notification={selectedNotification}
        onDismiss={() => setSelectedNotification(null)}
        onClose={async (note) => {
          await closeSelectedNotification(note);
          setSelectedNotification(null);
        }}
        onResolve={async (note) => {
          await resolveSelectedNotification(note);
          setSelectedNotification(null);
        }}
        onPostpone={async (postponedUntilUtc, note) => {
          await postponeSelectedNotification(postponedUntilUtc, note);
          setSelectedNotification(null);
        }}
        onGenericAction={async (actionCode, note, payloadJson) => {
          await runSelectedGenericAction(actionCode, note, payloadJson);
        }}
      />

      <BlockingNotificationModal
        notification={blockingNotification}
        onResolve={resolveBlockingNotification}
        onPostpone={postponeBlockingNotification}
      />
    </div>
  );
}

export default App;
