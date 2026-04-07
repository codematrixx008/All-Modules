using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Data;
using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Services;

public sealed class NotificationService : INotificationService
{
    private readonly INotificationRepository _notificationRepository;
    private readonly INotificationPushService _notificationPushService;
    private readonly IWebPushService _webPushService;

    public NotificationService(
        INotificationRepository notificationRepository,
        INotificationPushService notificationPushService,
        IWebPushService webPushService)
    {
        _notificationRepository = notificationRepository;
        _notificationPushService = notificationPushService;
        _webPushService = webPushService;
    }

    public async Task<List<int>> CreateForUsersAsync(CreateUserNotificationRequest request, int createdByUserId, CancellationToken cancellationToken)
    {
        var affectedUsers = await _notificationRepository.CreateForUsersAsync(request, createdByUserId, cancellationToken);
        await _notificationPushService.PushRefreshAsync(affectedUsers, cancellationToken);
        await _webPushService.SendToUsersAsync(affectedUsers, BuildPayload(request.Title, request.Message, request.NotificationType.ToString(), request.EntityType, request.EntityId, request.IsBlocking), cancellationToken);
        return affectedUsers;
    }

    public async Task<List<int>> CreateForRolesAsync(CreateRoleNotificationRequest request, int createdByUserId, CancellationToken cancellationToken)
    {
        var affectedUsers = await _notificationRepository.CreateForRolesAsync(request, createdByUserId, cancellationToken);
        await _notificationPushService.PushRefreshAsync(affectedUsers, cancellationToken);
        await _webPushService.SendToUsersAsync(affectedUsers, BuildPayload(request.Title, request.Message, request.NotificationType.ToString(), request.EntityType, request.EntityId, request.IsBlocking), cancellationToken);
        return affectedUsers;
    }

    public async Task<List<int>> CreateBroadcastAsync(CreateBroadcastNotificationRequest request, int createdByUserId, CancellationToken cancellationToken)
    {
        var affectedUsers = await _notificationRepository.CreateBroadcastAsync(request, createdByUserId, cancellationToken);
        await _notificationPushService.PushRefreshAsync(affectedUsers, cancellationToken);
        await _webPushService.SendToUsersAsync(affectedUsers, BuildPayload(request.Title, request.Message, request.NotificationType.ToString(), request.EntityType, request.EntityId, request.IsBlocking), cancellationToken);
        return affectedUsers;
    }

    public Task<NotificationSummaryResponse> GetSummaryAsync(int userId, CancellationToken cancellationToken)
        => _notificationRepository.GetSummaryAsync(userId, cancellationToken);

    public Task<IReadOnlyList<NotificationListItemResponse>> GetListAsync(int userId, NotificationListBucket bucket, int page, int pageSize, CancellationToken cancellationToken)
        => _notificationRepository.GetListAsync(userId, bucket, page, pageSize, cancellationToken);

    public Task<NotificationDetailResponse?> GetDetailAsync(long notificationRecipientId, int userId, CancellationToken cancellationToken)
        => _notificationRepository.GetDetailAsync(notificationRecipientId, userId, cancellationToken);

    public Task<NotificationDetailResponse?> GetBlockingActiveAsync(int userId, CancellationToken cancellationToken)
        => _notificationRepository.GetBlockingActiveAsync(userId, cancellationToken);

    public async Task MarkSeenAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
    {
        await _notificationRepository.UpdateSeenAsync(notificationRecipientId, userId, note, clientIp, userAgent, cancellationToken);
        await _notificationPushService.PushRefreshAsync(new[] { userId }, cancellationToken);
    }

    public async Task MarkClickedAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
    {
        await _notificationRepository.UpdateClickedAsync(notificationRecipientId, userId, note, clientIp, userAgent, cancellationToken);
        await _notificationPushService.PushRefreshAsync(new[] { userId }, cancellationToken);
    }

    public async Task CloseAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
    {
        await _notificationRepository.UpdateCloseAsync(notificationRecipientId, userId, note, clientIp, userAgent, cancellationToken);
        await _notificationPushService.PushRefreshAsync(new[] { userId }, cancellationToken);
    }

    public async Task PostponeAsync(long notificationRecipientId, int userId, DateTime postponedUntilUtc, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
    {
        await _notificationRepository.UpdatePostponeAsync(notificationRecipientId, userId, postponedUntilUtc, note, clientIp, userAgent, cancellationToken);
        await _notificationPushService.PushRefreshAsync(new[] { userId }, cancellationToken);
    }

    public async Task ResolveAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
    {
        await _notificationRepository.UpdateResolveAsync(notificationRecipientId, userId, note, clientIp, userAgent, cancellationToken);
        await _notificationPushService.PushRefreshAsync(new[] { userId }, cancellationToken);
    }

    public async Task GenericActionAsync(long notificationRecipientId, int userId, string actionCode, string? note, string? payloadJson, string? clientIp, string? userAgent, CancellationToken cancellationToken)
    {
        await _notificationRepository.UpdateGenericActionAsync(notificationRecipientId, userId, actionCode, note, payloadJson, clientIp, userAgent, cancellationToken);
        await _notificationPushService.PushRefreshAsync(new[] { userId }, cancellationToken);
    }

    public Task<AdminNotificationLookupsResponse> GetAdminLookupsAsync(CancellationToken cancellationToken)
        => _notificationRepository.GetAdminLookupsAsync(cancellationToken);

    public async Task SweepExpiredAsync(CancellationToken cancellationToken)
    {
        var affectedUsers = await _notificationRepository.ExpireDueNotificationsAsync(cancellationToken);
        if (affectedUsers.Count > 0)
        {
            await _notificationPushService.PushRefreshAsync(affectedUsers, cancellationToken);
        }
    }

    private static WebPushNotificationPayload BuildPayload(
        string title,
        string message,
        string notificationType,
        string? entityType,
        string? entityId,
        bool isBlocking)
        => new()
        {
            Title = title,
            Message = message,
            NotificationType = notificationType,
            EntityType = entityType,
            EntityId = entityId,
            IsBlocking = isBlocking,
            ActionUrl = "/"
        };
}
