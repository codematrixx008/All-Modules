using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Services;

public interface INotificationService
{
    Task<List<int>> CreateForUsersAsync(CreateUserNotificationRequest request, int createdByUserId, CancellationToken cancellationToken);
    Task<List<int>> CreateForRolesAsync(CreateRoleNotificationRequest request, int createdByUserId, CancellationToken cancellationToken);
    Task<List<int>> CreateBroadcastAsync(CreateBroadcastNotificationRequest request, int createdByUserId, CancellationToken cancellationToken);

    Task<NotificationSummaryResponse> GetSummaryAsync(int userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<NotificationListItemResponse>> GetListAsync(int userId, NotificationListBucket bucket, int page, int pageSize, CancellationToken cancellationToken);
    Task<NotificationDetailResponse?> GetDetailAsync(long notificationRecipientId, int userId, CancellationToken cancellationToken);
    Task<NotificationDetailResponse?> GetBlockingActiveAsync(int userId, CancellationToken cancellationToken);

    Task MarkSeenAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task MarkClickedAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task CloseAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task PostponeAsync(long notificationRecipientId, int userId, DateTime postponedUntilUtc, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task ResolveAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken);
    Task GenericActionAsync(long notificationRecipientId, int userId, string actionCode, string? note, string? payloadJson, string? clientIp, string? userAgent, CancellationToken cancellationToken);

    Task SweepExpiredAsync(CancellationToken cancellationToken);
    Task<AdminNotificationLookupsResponse> GetAdminLookupsAsync(CancellationToken cancellationToken);
}
