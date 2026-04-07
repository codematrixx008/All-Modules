using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Data;

public interface INotificationRepository
{
    Task<List<int>> CreateForUsersAsync(CreateUserNotificationRequest request, int createdByUserId, CancellationToken cancellationToken);
    Task<List<int>> CreateForRolesAsync(CreateRoleNotificationRequest request, int createdByUserId, CancellationToken cancellationToken);
    Task<List<int>> CreateBroadcastAsync(CreateBroadcastNotificationRequest request, int createdByUserId, CancellationToken cancellationToken);

    Task<NotificationSummaryResponse> GetSummaryAsync(int userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<NotificationListItemResponse>> GetListAsync(int userId, NotificationListBucket bucket, int page, int pageSize, CancellationToken cancellationToken);
    Task<NotificationDetailResponse?> GetDetailAsync(long notificationRecipientId, int userId, CancellationToken cancellationToken);
    Task<NotificationDetailResponse?> GetBlockingActiveAsync(int userId, CancellationToken cancellationToken);

    Task UpdateSeenAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task UpdateClickedAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task UpdateCloseAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task UpdatePostponeAsync(long notificationRecipientId, int userId, DateTime postponedUntilUtc, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task UpdateResolveAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task UpdateGenericActionAsync(long notificationRecipientId, int userId, string actionCode, string? note, string? payloadJson, string? clientIp, string? userAgent, CancellationToken cancellationToken);

    Task<IReadOnlyList<int>> ExpireDueNotificationsAsync(CancellationToken cancellationToken);
    Task<AdminNotificationLookupsResponse> GetAdminLookupsAsync(CancellationToken cancellationToken);

    Task UpsertWebPushSubscriptionAsync(int userId, RegisterPushSubscriptionRequest request, string? clientIp, CancellationToken cancellationToken);
    Task DeactivateWebPushSubscriptionAsync(int userId, string endpoint, CancellationToken cancellationToken);
    Task<IReadOnlyList<WebPushSubscriptionRow>> GetActiveWebPushSubscriptionsAsync(IEnumerable<int> userIds, CancellationToken cancellationToken);
    Task MarkWebPushSubscriptionSuccessAsync(string endpoint, CancellationToken cancellationToken);
    Task MarkWebPushSubscriptionFailureAsync(string endpoint, string failureReason, bool deactivate, CancellationToken cancellationToken);
}
