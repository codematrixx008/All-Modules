import React, { useEffect, useMemo, useState } from 'react';
import {
  createBroadcastNotification,
  createRoleNotification,
  createUserNotification,
  getAdminNotificationLookups,
} from '../api/notificationApi';
import {
  AdminLookupRole,
  AdminLookupUser,
  CreateBroadcastNotificationRequest,
  CreateRoleNotificationRequest,
  CreateUserNotificationRequest,
  NotificationType,
} from '../types/notificationTypes';
// @ts-ignore: side-effect import of CSS file without declaration
import '../styles/AdminNotificationPublisher.css';

type PublishTarget = 'User' | 'Role' | 'Broadcast';

type NotificationTemplate = {
  id: string;
  label: string;
  description: string;
  target: PublishTarget;
  title: string;
  message: string;
  notificationType: NotificationType;
  actionComponentType: string;
  entityType: string;
  prioritySort: number;
  isBlocking: boolean;
  payloadJson: string;
};

const notificationTypes: NotificationType[] = [
  'Broadcast',
  'Normal',
  'Warning',
  'CriticalL1',
  'CriticalL2',
  'CriticalL3',
];

const actionComponentOptions = [
  'AcknowledgementOnly',
  'MarginReview',
  'SystemBroadcast',
];

const templates: NotificationTemplate[] = [
  {
    id: 'broadcast-info',
    label: 'Broadcast Info',
    description: 'Public informational notice for everyone.',
    target: 'Broadcast',
    title: 'Scheduled maintenance notice',
    message: 'The system will be under maintenance tonight from 11:00 PM to 12:00 AM.',
    notificationType: 'Broadcast',
    actionComponentType: 'SystemBroadcast',
    entityType: 'Maintenance',
    prioritySort: 10,
    isBlocking: false,
    payloadJson: '{\n  "window": "11 PM - 12 AM",\n  "impact": "Read-only mode"\n}',
  },
  {
    id: 'warning-review',
    label: 'Warning Review',
    description: 'Requires user attention but not app blocking.',
    target: 'User',
    title: 'Order requires review',
    message: 'Order SO-45123 has pricing variance and needs review.',
    notificationType: 'Warning',
    actionComponentType: 'MarginReview',
    entityType: 'SalesOrder',
    prioritySort: 50,
    isBlocking: false,
    payloadJson: '{\n  "orderNo": "SO-45123",\n  "customer": "ABC Corp"\n}',
  },
  {
    id: 'critical-manager',
    label: 'Critical Blocking',
    description: 'Manager acknowledgement required before continuing.',
    target: 'Role',
    title: 'Critical policy acknowledgement required',
    message: 'Please review and acknowledge the urgent operational policy update before proceeding.',
    notificationType: 'CriticalL2',
    actionComponentType: 'AcknowledgementOnly',
    entityType: 'Policy',
    prioritySort: 100,
    isBlocking: true,
    payloadJson: '{\n  "policyCode": "OPS-CRIT-2026",\n  "category": "Operations"\n}',
  },
];

function toLocalDateTimeInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const mi = pad(date.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

function toUtcOrNull(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

function formatUserLabel(user: AdminLookupUser) {
  return `${user.displayName} (${user.userId})`;
}

export function AdminNotificationPublisher({
  accessToken,
  onPublished,
}: {
  accessToken: string;
  onPublished: () => Promise<void>;
}) {
  const [target, setTarget] = useState<PublishTarget>('User');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [notificationType, setNotificationType] = useState<NotificationType>('Normal');
  const [actionComponentType, setActionComponentType] = useState('AcknowledgementOnly');
  const [entityType, setEntityType] = useState('');
  const [entityId, setEntityId] = useState('');
  const [prioritySort, setPrioritySort] = useState(10);
  const [isBlocking, setIsBlocking] = useState(false);
  const [startUtc, setStartUtc] = useState(toLocalDateTimeInputValue(new Date()));
  const [endUtc, setEndUtc] = useState('');
  const [payloadJson, setPayloadJson] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([1001]);
  const [selectedRoleNames, setSelectedRoleNames] = useState<string[]>(['Manager']);
  const [userSearch, setUserSearch] = useState('');
  const [roleSearch, setRoleSearch] = useState('');
  const [users, setUsers] = useState<AdminLookupUser[]>([]);
  const [roles, setRoles] = useState<AdminLookupRole[]>([]);
  const [isLookupLoading, setIsLookupLoading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [lastTemplateId, setLastTemplateId] = useState<string>('');

  useEffect(() => {
    let isMounted = true;

    async function loadLookups() {
      setIsLookupLoading(true);
      try {
        const response = await getAdminNotificationLookups(accessToken);
        if (!isMounted) return;
        setUsers(response.users);
        setRoles(response.roles);

        if (response.users.length > 0 && selectedUserIds.length === 0) {
          setSelectedUserIds([response.users[0].userId]);
        }
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load users and roles.');
      } finally {
        if (isMounted) {
          setIsLookupLoading(false);
        }
      }
    }

    loadLookups().catch(console.error);

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  const filteredUsers = useMemo(() => {
    const term = userSearch.trim().toLowerCase();
    if (!term) return users;

    return users.filter((user) =>
      [user.displayName, user.userName, String(user.userId), user.roleNames.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [userSearch, users]);

  const filteredRoles = useMemo(() => {
    const term = roleSearch.trim().toLowerCase();
    if (!term) return roles;

    return roles.filter((role) => `${role.roleName} ${role.userCount}`.toLowerCase().includes(term));
  }, [roleSearch, roles]);

  const selectedUsers = useMemo(
    () => users.filter((user) => selectedUserIds.includes(user.userId)),
    [selectedUserIds, users]
  );

  const selectedRoles = useMemo(
    () => roles.filter((role) => selectedRoleNames.includes(role.roleName)),
    [roles, selectedRoleNames]
  );

  const previewAudienceText = useMemo(() => {
    if (target === 'Broadcast') return 'All active users';
    if (target === 'User') {
      if (selectedUsers.length === 0) return 'No users selected';
      return selectedUsers.map((user) => formatUserLabel(user)).join(', ');
    }
    if (selectedRoles.length === 0) return 'No roles selected';
    return selectedRoles.map((role) => `${role.roleName} (${role.userCount})`).join(', ');
  }, [selectedRoles, selectedUsers, target]);

  const previewSeverityClass = useMemo(
    () => `severity-pill severity-${notificationType.toLowerCase()}`,
    [notificationType]
  );

  const applyTargetDefaults = (nextTarget: PublishTarget) => {
    setTarget(nextTarget);
    setStatusMessage('');
    setErrorMessage('');

    if (nextTarget === 'Broadcast') {
      setNotificationType('Broadcast');
      setActionComponentType('SystemBroadcast');
      setIsBlocking(false);
    } else {
      if (notificationType === 'Broadcast') setNotificationType('Normal');
      if (actionComponentType === 'SystemBroadcast') setActionComponentType('AcknowledgementOnly');
    }
  };

  const applyTemplate = (template: NotificationTemplate) => {
    setLastTemplateId(template.id);
    setTarget(template.target);
    setTitle(template.title);
    setMessage(template.message);
    setNotificationType(template.notificationType);
    setActionComponentType(template.actionComponentType);
    setEntityType(template.entityType);
    setEntityId('');
    setPrioritySort(template.prioritySort);
    setIsBlocking(template.isBlocking);
    setPayloadJson(template.payloadJson);
    setStartUtc(toLocalDateTimeInputValue(new Date()));
    setEndUtc('');
    setStatusMessage(`Template applied: ${template.label}`);
    setErrorMessage('');

    if (template.target === 'Broadcast') {
      setSelectedRoleNames([]);
    }
  };

  const resetForm = () => {
    setLastTemplateId('');
    setTarget('User');
    setTitle('');
    setMessage('');
    setNotificationType('Normal');
    setActionComponentType('AcknowledgementOnly');
    setEntityType('');
    setEntityId('');
    setPrioritySort(10);
    setIsBlocking(false);
    setStartUtc(toLocalDateTimeInputValue(new Date()));
    setEndUtc('');
    setPayloadJson('');
    setSelectedUserIds(users.length > 0 ? [users[0].userId] : [1001]);
    setSelectedRoleNames([]);
    setUserSearch('');
    setRoleSearch('');
    setStatusMessage('Form reset.');
    setErrorMessage('');
  };

  const validatePayloadJson = () => {
    if (!payloadJson.trim()) return true;
    try {
      JSON.parse(payloadJson);
      return true;
    } catch {
      return false;
    }
  };

  const toggleUser = (userId: number) => {
    setSelectedUserIds((current) =>
      current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId]
    );
  };

  const toggleRole = (roleName: string) => {
    setSelectedRoleNames((current) =>
      current.includes(roleName)
        ? current.filter((name) => name !== roleName)
        : [...current, roleName]
    );
  };

  const submit = async () => {
    setStatusMessage('');
    setErrorMessage('');

    if (!title.trim()) {
      setErrorMessage('Title is required.');
      return;
    }

    if (!message.trim()) {
      setErrorMessage('Message is required.');
      return;
    }

    if (!validatePayloadJson()) {
      setErrorMessage('Payload JSON is invalid.');
      return;
    }

    if (target === 'User' && selectedUserIds.length === 0) {
      setErrorMessage('Select at least one user.');
      return;
    }

    if (target === 'Role' && selectedRoleNames.length === 0) {
      setErrorMessage('Select at least one role.');
      return;
    }

    setIsPublishing(true);

    try {
      if (target === 'User') {
        const request: CreateUserNotificationRequest = {
          userIds: selectedUserIds,
          title: title.trim(),
          message: message.trim(),
          notificationType,
          actionComponentType,
          entityType: entityType.trim() || null,
          entityId: entityId.trim() || null,
          prioritySort,
          isBlocking,
          startUtc: toUtcOrNull(startUtc)!,
          endUtc: toUtcOrNull(endUtc),
          payloadJson: payloadJson.trim() || null,
        };

        await createUserNotification(accessToken, request);
      } else if (target === 'Role') {
        const request: CreateRoleNotificationRequest = {
          roleNames: selectedRoleNames,
          title: title.trim(),
          message: message.trim(),
          notificationType,
          actionComponentType,
          entityType: entityType.trim() || null,
          entityId: entityId.trim() || null,
          prioritySort,
          isBlocking,
          startUtc: toUtcOrNull(startUtc)!,
          endUtc: toUtcOrNull(endUtc),
          payloadJson: payloadJson.trim() || null,
        };

        await createRoleNotification(accessToken, request);
      } else {
        const request: CreateBroadcastNotificationRequest = {
          title: title.trim(),
          message: message.trim(),
          notificationType: 'Broadcast',
          actionComponentType: 'SystemBroadcast',
          entityType: entityType.trim() || null,
          entityId: entityId.trim() || null,
          prioritySort,
          isBlocking: false,
          startUtc: toUtcOrNull(startUtc)!,
          endUtc: toUtcOrNull(endUtc),
          payloadJson: payloadJson.trim() || null,
        };

        await createBroadcastNotification(accessToken, request);
      }

      setStatusMessage('Notification published successfully.');
      await onPublished();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Publish failed.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <section className="hero-card admin-publisher-card">
      <div className="admin-publisher-header">
        <div>
          <h3>Publish Notification</h3>
          <p>Choose audience, apply a template, preview, and publish without leaving the page.</p>
        </div>
        <div className="button-row">
          <button className="secondary-button" type="button" onClick={resetForm}>
            Reset
          </button>
        </div>
      </div>

      <div className="template-strip">
        {templates.map((template) => (
          <button
            key={template.id}
            type="button"
            className={`template-chip ${lastTemplateId === template.id ? 'active' : ''}`}
            onClick={() => applyTemplate(template)}
          >
            <span>{template.label}</span>
            <small>{template.description}</small>
          </button>
        ))}
      </div>

      <div className="admin-layout-grid">
        <div className="admin-form-panel">
          <div className="field-block field-span-3" >
            <label className="field-label">Target</label>
            <div className="target-toggle-row">
              <button
                type="button"
                className={`toggle-chip ${target === 'User' ? 'active' : ''}`}
                onClick={() => applyTargetDefaults('User')}
              >
                Specific User
              </button>
              <button
                type="button"
                className={`toggle-chip ${target === 'Role' ? 'active' : ''}`}
                onClick={() => applyTargetDefaults('Role')}
              >
                Specific Role
              </button>
              <button
                type="button"
                className={`toggle-chip ${target === 'Broadcast' ? 'active' : ''}`}
                onClick={() => applyTargetDefaults('Broadcast')}
              >
                All Users / Broadcast
              </button>
            </div>
          </div>

          {target === 'User' && (
            <div className="field-block field-span-3">
              <label className="field-label">Users</label>
              <input
                className="text-input"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by display name, user name, role, or id"
              />
              <div className="selection-panel">
                {isLookupLoading ? (
                  <div className="selection-empty">Loading users…</div>
                ) : filteredUsers.length === 0 ? (
                  <div className="selection-empty">No users match your search.</div>
                ) : (
                  filteredUsers.map((user) => {
                    const checked = selectedUserIds.includes(user.userId);
                    return (
                      <label key={user.userId} className={`selection-card ${checked ? 'selected' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleUser(user.userId)}
                        />
                        <div className="selection-chip-line">
                          <span className="user-chip">
                            {user.displayName}
                          </span>

                          <span className="user-chip subtle">
                            @{user.userName}
                          </span>

                          <span className="user-chip subtle">
                            {user.userId}
                          </span>

                          {user.roleNames.map((roleName) => (
                            <span key={roleName} className="user-chip role">
                              {roleName}
                            </span>
                          ))}
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {target === 'Role' && (
            <div className="field-block field-span-3">
              <label className="field-label">Roles</label>
              <input
                className="text-input"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Search role"
              />
              <div className="selection-panel">
                {isLookupLoading ? (
                  <div className="selection-empty">Loading roles…</div>
                ) : filteredRoles.length === 0 ? (
                  <div className="selection-empty">No roles match your search.</div>
                ) : (
                  filteredRoles.map((role) => {
                    const checked = selectedRoleNames.includes(role.roleName);
                    return (
                      <label key={role.roleName} className={`selection-card ${checked ? 'selected' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRole(role.roleName)}
                        />
                        <div className="selection-chip-line">
                          <span className="user-chip role">
                            {role.roleName}
                          </span>

                          <span className="user-chip subtle">
                            {role.userCount} user(s)
                          </span>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div className="admin-form-grid compact">
            <div className="field-block field-span-2">
              <label className="field-label">Title</label>
              <input
                className="text-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter title"
              />
            </div>

            <div className="field-block">
              <label className="field-label">Notification Type</label>
              <select
                className="text-input"
                value={notificationType}
                onChange={(e) => setNotificationType(e.target.value as NotificationType)}
                disabled={target === 'Broadcast'}
              >
                {notificationTypes.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-block field-span-3">
              <label className="field-label">Message</label>
              <textarea
                className="text-input"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Enter message"
              />
            </div>

            <div className="field-block">
              <label className="field-label">Action Component</label>
              <select
                className="text-input"
                value={actionComponentType}
                onChange={(e) => setActionComponentType(e.target.value)}
                disabled={target === 'Broadcast'}
              >
                {actionComponentOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-block">
              <label className="field-label">Entity Type</label>
              <input
                className="text-input"
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
                placeholder="SalesOrder"
              />
            </div>

            <div className="field-block">
              <label className="field-label">Entity ID</label>
              <input
                className="text-input"
                value={entityId}
                onChange={(e) => setEntityId(e.target.value)}
                placeholder="45123"
              />
            </div>

            <div className="field-block">
              <label className="field-label">Priority Sort</label>
              <input
                className="text-input"
                type="number"
                value={prioritySort}
                onChange={(e) => setPrioritySort(Number(e.target.value) || 0)}
              />
            </div>

            <div className="field-block">
              <label className="field-label">Start</label>
              <input
                className="text-input"
                type="datetime-local"
                value={startUtc}
                onChange={(e) => setStartUtc(e.target.value)}
              />
            </div>

            <div className="field-block">
              <label className="field-label">End</label>
              <input
                className="text-input"
                type="datetime-local"
                value={endUtc}
                onChange={(e) => setEndUtc(e.target.value)}
              />
            </div>

            <div className="field-block field-span-3">
              <label className="field-label checkbox-line">
                <input
                  type="checkbox"
                  checked={isBlocking}
                  onChange={(e) => setIsBlocking(e.target.checked)}
                  disabled={target === 'Broadcast'}
                />
                Blocking notification
              </label>
            </div>

            <div className="field-block field-span-3">
              <label className="field-label">Payload JSON</label>
              <textarea
                className="text-input"
                rows={6}
                value={payloadJson}
                onChange={(e) => setPayloadJson(e.target.value)}
                placeholder='{"orderNo":"SO-45123","module":"Sales"}'
              />
            </div>
          </div>

          {statusMessage && <div className="success-banner">{statusMessage}</div>}
          {errorMessage && <div className="error-banner">{errorMessage}</div>}

          <div className="button-row">
            <button
              className="primary-button"
              type="button"
              onClick={() => submit().catch(console.error)}
              disabled={isPublishing}
            >
              {isPublishing ? 'Publishing...' : 'Publish Notification'}
            </button>
          </div>
        </div>

        <aside className="preview-panel">
          <div className="preview-header">
            <h3>Preview</h3>
            <p>Quick visual check before publishing.</p>
          </div>

          <div className="notification-preview-card">
            <div className="notification-list-item-top">
              <span className={previewSeverityClass}>{target === 'Broadcast' ? 'Broadcast' : notificationType}</span>
              {isBlocking && target !== 'Broadcast' && <span className="blocking-pill">Blocking</span>}
            </div>
            <div className="notification-title">{title || 'Notification title preview'}</div>
            <div className="notification-message">{message || 'Notification message preview will appear here.'}</div>
            <div className="notification-meta">
              <span className="status-pill">{actionComponentType}</span>
              {entityType && <span className="status-pill">{entityType}</span>}
              {entityId && <span className="status-pill">#{entityId}</span>}
            </div>
          </div>

          <div className="preview-detail-grid">
            <div className="preview-detail-card">
              <div className="summary-label">Audience</div>
              <div className="preview-detail-value">{previewAudienceText}</div>
            </div>
            <div className="preview-detail-card">
              <div className="summary-label">Priority</div>
              <div className="preview-detail-value">{prioritySort}</div>
            </div>
          </div>

          <div className="preview-stack">
            <div className="preview-section">
              <div className="field-label">Selected targets</div>
              <div className="selected-chip-wrap">
                {target === 'Broadcast' ? (
                  <span className="mini-tag filled">All active users</span>
                ) : target === 'User' ? (
                  selectedUsers.length > 0 ? (
                    selectedUsers.map((user) => (
                      <span key={user.userId} className="mini-tag filled">
                        {formatUserLabel(user)}
                      </span>
                    ))
                  ) : (
                    <span className="helper-text">No users selected.</span>
                  )
                ) : selectedRoles.length > 0 ? (
                  selectedRoles.map((role) => (
                    <span key={role.roleName} className="mini-tag filled">
                      {role.roleName} ({role.userCount})
                    </span>
                  ))
                ) : (
                  <span className="helper-text">No roles selected.</span>
                )}
              </div>
            </div>

            <div className="preview-section">
              <div className="field-label">Payload preview</div>
              <pre className="json-preview small-json-preview">
                {payloadJson.trim() || '{\n  "payload": "optional"\n}'}
              </pre>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
