import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  closeNotification,
  getBlockingNotification,
  getNotificationDetail,
  getNotificationList,
  getNotificationSummary,
  markClicked,
  markSeen,
  postponeNotification,
  resolveNotification,
  runGenericAction,
} from '../api/notificationApi';
import {
  NotificationBucket,
  NotificationDetail,
  NotificationListItem,
  NotificationSummary,
} from '../types/notificationTypes';

const emptySummary: NotificationSummary = {
  totalVisibleCount: 0,
  unreadCount: 0,
  needsActionCount: 0,
  postponedCount: 0,
  hasWarning: false,
  hasCritical: false,
  hasBlockingCritical: false,
  highestSeverity: null,
};

export function useNotifications(accessToken: string) {
  const [summary, setSummary] = useState<NotificationSummary>(emptySummary);
  const [selectedBucket, setSelectedBucket] = useState<NotificationBucket>('Inbox');
  const [list, setList] = useState<NotificationListItem[]>([]);
  const [selectedNotification, setSelectedNotification] = useState<NotificationDetail | null>(null);
  const [blockingNotification, setBlockingNotification] = useState<NotificationDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const refreshAll = useCallback(async () => {
    if (!accessToken) return;

    setIsLoading(true);

    try {
      const [summaryResult, listResult, blockingResult] = await Promise.all([
        getNotificationSummary(accessToken),
        getNotificationList(accessToken, selectedBucket),
        getBlockingNotification(accessToken),
      ]);

      setSummary(summaryResult);
      setList(listResult);
      setBlockingNotification(blockingResult);
    } catch (error) {
      console.error('Failed to refresh notifications', error);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, selectedBucket]);

  const refreshBucket = useCallback(async (bucket: NotificationBucket) => {
    if (!accessToken) return;

    setSelectedBucket(bucket);
    setIsLoading(true);
    try {
      const result = await getNotificationList(accessToken, bucket);
      setList(result);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  const openNotification = useCallback(async (notificationRecipientId: number) => {
    try {
      await markClicked(accessToken, notificationRecipientId);
      await markSeen(accessToken, notificationRecipientId);

      const detail = await getNotificationDetail(accessToken, notificationRecipientId);
      setSelectedNotification(detail);

      const [summaryResult, listResult] = await Promise.all([
        getNotificationSummary(accessToken),
        getNotificationList(accessToken, selectedBucket),
      ]);

      setSummary(summaryResult);
      setList(listResult);
    } catch (error) {
      console.error('Failed to open notification', error);
    }
  }, [accessToken]);

  const closeSelectedNotification = useCallback(async (note?: string) => {
    if (!selectedNotification) return;
    await closeNotification(accessToken, selectedNotification.notificationRecipientId, { note });
    setSelectedNotification(null);
    await refreshAll();
  }, [accessToken, selectedNotification, refreshAll]);

  const postponeSelectedNotification = useCallback(async (postponedUntilUtc: string, note?: string) => {
    if (!selectedNotification) return;
    await postponeNotification(accessToken, selectedNotification.notificationRecipientId, { postponedUntilUtc, note });
    setSelectedNotification(null);
    await refreshAll();
  }, [accessToken, selectedNotification, refreshAll]);

  const resolveSelectedNotification = useCallback(async (note?: string) => {
    if (!selectedNotification) return;
    await resolveNotification(accessToken, selectedNotification.notificationRecipientId, { note });
    setSelectedNotification(null);
    await refreshAll();
  }, [accessToken, selectedNotification, refreshAll]);

  const runSelectedGenericAction = useCallback(async (actionCode: string, note?: string, payloadJson?: string) => {
    if (!selectedNotification) return;
    await runGenericAction(accessToken, selectedNotification.notificationRecipientId, { actionCode, note, payloadJson });
    await refreshAll();
  }, [accessToken, selectedNotification, refreshAll]);

  const resolveBlockingNotification = useCallback(async (note?: string) => {
    if (!blockingNotification) return;

    const notificationId = blockingNotification.notificationRecipientId;

    // hide immediately from UI
    setBlockingNotification(null);

    try {
      await resolveNotification(accessToken, notificationId, { note });
      await refreshAll();
    } catch (error) {
      console.error('Failed to resolve blocking notification', error);
      await refreshAll();
    }
  }, [blockingNotification, accessToken, refreshAll]);

  const postponeBlockingNotification = useCallback(
    async (postponedUntilUtc: string, note?: string) => {
      if (!blockingNotification) return;

      const notificationId = blockingNotification.notificationRecipientId;

      // hide immediately from UI
      setBlockingNotification(null);

      try {
        await postponeNotification(accessToken, notificationId, {
          postponedUntilUtc,
          note,
        });

        await refreshAll();
      } catch (error) {
        console.error('Failed to postpone blocking notification', error);

        // restore if API fails
        await refreshAll();
      }
    },
    [blockingNotification, accessToken, refreshAll]
  );

  useEffect(() => {
    refreshAll().catch(console.error);
  }, [refreshAll]);

  const uiState = useMemo(() => ({
    bellClassName: [
      summary.unreadCount > 0 ? 'bell-has-unread' : '',
      summary.hasCritical ? 'bell-critical' : '',
      summary.hasWarning && !summary.hasCritical ? 'bell-warning' : '',
    ].filter(Boolean).join(' '),
  }), [summary.hasCritical, summary.hasWarning, summary.unreadCount]);

  return {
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
  };
}
