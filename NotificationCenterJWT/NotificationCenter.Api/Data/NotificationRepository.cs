using System.Data;
using System.Text.Json;
using Dapper;
using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Data;

public sealed class NotificationRepository : INotificationRepository
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public NotificationRepository(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    public async Task<List<int>> CreateForUsersAsync(CreateUserNotificationRequest request, int createdByUserId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var affectedUsers = await connection.QueryAsync<int>(
            new CommandDefinition(
                "dbo.spn_Notification_CreateForUsers",
                new
                {
                    UserIdsJson = JsonSerializer.Serialize(request.UserIds),
                    request.Title,
                    request.Message,
                    NotificationType = request.NotificationType.ToString(),
                    request.ActionComponentType,
                    request.EntityType,
                    request.EntityId,
                    request.PrioritySort,
                    request.IsBlocking,
                    request.StartUtc,
                    request.EndUtc,
                    request.PayloadJson,
                    CreatedByUserId = createdByUserId
                },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return affectedUsers.Distinct().ToList();
    }

    public async Task<List<int>> CreateForRolesAsync(CreateRoleNotificationRequest request, int createdByUserId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var affectedUsers = await connection.QueryAsync<int>(
            new CommandDefinition(
                "dbo.spn_Notification_CreateForRoles",
                new
                {
                    RoleNamesJson = JsonSerializer.Serialize(request.RoleNames),
                    request.Title,
                    request.Message,
                    NotificationType = request.NotificationType.ToString(),
                    request.ActionComponentType,
                    request.EntityType,
                    request.EntityId,
                    request.PrioritySort,
                    request.IsBlocking,
                    request.StartUtc,
                    request.EndUtc,
                    request.PayloadJson,
                    CreatedByUserId = createdByUserId
                },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return affectedUsers.Distinct().ToList();
    }

    public async Task<List<int>> CreateBroadcastAsync(CreateBroadcastNotificationRequest request, int createdByUserId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var affectedUsers = await connection.QueryAsync<int>(
            new CommandDefinition(
                "dbo.spn_Notification_CreateBroadcast",
                new
                {
                    request.Title,
                    request.Message,
                    NotificationType = request.NotificationType.ToString(),
                    request.ActionComponentType,
                    request.EntityType,
                    request.EntityId,
                    request.PrioritySort,
                    request.IsBlocking,
                    request.StartUtc,
                    request.EndUtc,
                    request.PayloadJson,
                    CreatedByUserId = createdByUserId
                },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return affectedUsers.Distinct().ToList();
    }

    public async Task<NotificationSummaryResponse> GetSummaryAsync(int userId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var row = await connection.QueryFirstOrDefaultAsync<NotificationSummaryRow>(
            new CommandDefinition(
                "dbo.spn_Notification_GetSummaryForUser",
                new { UserId = userId },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        row ??= new NotificationSummaryRow();

        return new NotificationSummaryResponse
        {
            TotalVisibleCount = row.TotalVisibleCount,
            UnreadCount = row.UnreadCount,
            NeedsActionCount = row.NeedsActionCount,
            PostponedCount = row.PostponedCount,
            HasWarning = row.HasWarning,
            HasCritical = row.HasCritical,
            HasBlockingCritical = row.HasBlockingCritical,
            HighestSeverity = ParseNotificationType(row.HighestSeverity)
        };
    }

    public async Task<IReadOnlyList<NotificationListItemResponse>> GetListAsync(int userId, NotificationListBucket bucket, int page, int pageSize, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<NotificationListItemRow>(
            new CommandDefinition(
                "dbo.spn_Notification_ListForUser",
                new { UserId = userId, Bucket = bucket.ToString(), Page = page, PageSize = pageSize },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return rows.Select(MapListItem).ToList();
    }

    public async Task<NotificationDetailResponse?> GetDetailAsync(long notificationRecipientId, int userId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var row = await connection.QueryFirstOrDefaultAsync<NotificationDetailRow>(
            new CommandDefinition(
                "dbo.spn_Notification_GetRecipientDetail",
                new { NotificationRecipientId = notificationRecipientId, UserId = userId },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return row is null ? null : MapDetail(row);
    }

    public async Task<NotificationDetailResponse?> GetBlockingActiveAsync(int userId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var row = await connection.QueryFirstOrDefaultAsync<NotificationDetailRow>(
            new CommandDefinition(
                "dbo.spn_Notification_GetBlockingForUser",
                new { UserId = userId },
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return row is null ? null : MapDetail(row);
    }

    public Task UpdateSeenAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
        => ExecuteActionAsync("dbo.spn_Notification_Seen", notificationRecipientId, userId, note, null, null, clientIp, userAgent, cancellationToken);

    public Task UpdateClickedAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
        => ExecuteActionAsync("dbo.spn_Notification_Clicked", notificationRecipientId, userId, note, null, null, clientIp, userAgent, cancellationToken);

    public Task UpdateCloseAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
        => ExecuteActionAsync("dbo.spn_Notification_Close", notificationRecipientId, userId, note, null, null, clientIp, userAgent, cancellationToken);

    public Task UpdatePostponeAsync(long notificationRecipientId, int userId, DateTime postponedUntilUtc, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
        => ExecuteActionAsync("dbo.spn_Notification_Postpone", notificationRecipientId, userId, note, postponedUntilUtc, null, clientIp, userAgent, cancellationToken);

    public Task UpdateResolveAsync(long notificationRecipientId, int userId, string? note, string? clientIp, string? userAgent, CancellationToken cancellationToken)
        => ExecuteActionAsync("dbo.spn_Notification_Resolve", notificationRecipientId, userId, note, null, null, clientIp, userAgent, cancellationToken);

    public Task UpdateGenericActionAsync(long notificationRecipientId, int userId, string actionCode, string? note, string? payloadJson, string? clientIp, string? userAgent, CancellationToken cancellationToken)
        => ExecuteActionAsync("dbo.spn_Notification_GenericAction", notificationRecipientId, userId, note, null, new { ActionCode = actionCode, PayloadJson = payloadJson }, clientIp, userAgent, cancellationToken);

    public async Task<IReadOnlyList<int>> ExpireDueNotificationsAsync(CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<int>(
            new CommandDefinition(
                "dbo.spn_Notification_ExpireDueRecipients",
                commandType: CommandType.StoredProcedure,
                cancellationToken: cancellationToken));

        return rows.Distinct().ToList();
    }

    public async Task<AdminNotificationLookupsResponse> GetAdminLookupsAsync(CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();

        var userRows = await connection.QueryAsync<AdminLookupUserRow>(
            new CommandDefinition(
                @"SELECT du.UserId, du.UserName, du.DisplayName, dur.RoleName
                  FROM dbo.DemoUser du
                  LEFT JOIN dbo.DemoUserRole dur ON dur.UserId = du.UserId
                  WHERE du.IsActive = 1
                  ORDER BY du.DisplayName, du.UserId, dur.RoleName;",
                cancellationToken: cancellationToken));

        var roleRows = await connection.QueryAsync<AdminLookupRoleRow>(
            new CommandDefinition(
                @"SELECT dur.RoleName, COUNT(DISTINCT dur.UserId) AS UserCount
                  FROM dbo.DemoUserRole dur
                  INNER JOIN dbo.DemoUser du ON du.UserId = dur.UserId AND du.IsActive = 1
                  GROUP BY dur.RoleName
                  ORDER BY dur.RoleName;",
                cancellationToken: cancellationToken));

        var users = userRows
            .GroupBy(r => new { r.UserId, r.UserName, r.DisplayName })
            .Select(group => new AdminLookupUserResponse
            {
                UserId = group.Key.UserId,
                UserName = group.Key.UserName,
                DisplayName = group.Key.DisplayName,
                RoleNames = group
                    .Select(x => x.RoleName)
                    .Where(x => !string.IsNullOrWhiteSpace(x))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .Cast<string>()
                    .ToList()
            })
            .OrderBy(x => x.DisplayName, StringComparer.OrdinalIgnoreCase)
            .ThenBy(x => x.UserId)
            .ToList();

        var roles = roleRows
            .Select(row => new AdminLookupRoleResponse
            {
                RoleName = row.RoleName,
                UserCount = row.UserCount
            })
            .OrderBy(x => x.RoleName, StringComparer.OrdinalIgnoreCase)
            .ToList();

        return new AdminNotificationLookupsResponse
        {
            Users = users,
            Roles = roles
        };
    }

    public async Task UpsertWebPushSubscriptionAsync(int userId, RegisterPushSubscriptionRequest request, string? clientIp, CancellationToken cancellationToken)
    {
        const string sql = """
MERGE dbo.WebPushSubscription AS target
USING (SELECT @Endpoint AS Endpoint) AS source
ON target.Endpoint = source.Endpoint
WHEN MATCHED THEN
    UPDATE SET
        UserId = @UserId,
        P256dh = @P256dh,
        Auth = @Auth,
        DeviceName = @DeviceName,
        BrowserName = @BrowserName,
        UserAgent = @UserAgent,
        ClientIp = @ClientIp,
        IsActive = 1,
        UpdatedUtc = SYSUTCDATETIME(),
        LastSeenUtc = SYSUTCDATETIME(),
        LastFailureUtc = NULL,
        LastFailureReason = NULL
WHEN NOT MATCHED THEN
    INSERT (UserId, Endpoint, P256dh, Auth, DeviceName, BrowserName, UserAgent, ClientIp, IsActive, CreatedUtc, UpdatedUtc, LastSeenUtc)
    VALUES (@UserId, @Endpoint, @P256dh, @Auth, @DeviceName, @BrowserName, @UserAgent, @ClientIp, 1, SYSUTCDATETIME(), SYSUTCDATETIME(), SYSUTCDATETIME());
""";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new
                {
                    UserId = userId,
                    request.Endpoint,
                    request.P256dh,
                    request.Auth,
                    request.DeviceName,
                    request.BrowserName,
                    request.UserAgent,
                    ClientIp = clientIp
                },
                cancellationToken: cancellationToken));
    }

    public async Task DeactivateWebPushSubscriptionAsync(int userId, string endpoint, CancellationToken cancellationToken)
    {
        const string sql = """
UPDATE dbo.WebPushSubscription
SET IsActive = 0,
    UpdatedUtc = SYSUTCDATETIME()
WHERE UserId = @UserId
  AND Endpoint = @Endpoint;
""";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new { UserId = userId, Endpoint = endpoint },
                cancellationToken: cancellationToken));
    }

    public async Task<IReadOnlyList<WebPushSubscriptionRow>> GetActiveWebPushSubscriptionsAsync(IEnumerable<int> userIds, CancellationToken cancellationToken)
    {
        var distinctUserIds = userIds.Distinct().ToArray();
        if (distinctUserIds.Length == 0)
        {
            return Array.Empty<WebPushSubscriptionRow>();
        }

        const string sql = """
SELECT WebPushSubscriptionId,
       UserId,
       Endpoint,
       P256dh,
       Auth,
       DeviceName,
       BrowserName,
       UserAgent
FROM dbo.WebPushSubscription
WHERE IsActive = 1
  AND UserId IN @UserIds;
""";

        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<WebPushSubscriptionRow>(
            new CommandDefinition(
                sql,
                new { UserIds = distinctUserIds },
                cancellationToken: cancellationToken));

        return rows.ToList();
    }

    public async Task MarkWebPushSubscriptionSuccessAsync(string endpoint, CancellationToken cancellationToken)
    {
        const string sql = """
UPDATE dbo.WebPushSubscription
SET LastSeenUtc = SYSUTCDATETIME(),
    UpdatedUtc = SYSUTCDATETIME(),
    LastFailureUtc = NULL,
    LastFailureReason = NULL
WHERE Endpoint = @Endpoint;
""";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new { Endpoint = endpoint },
                cancellationToken: cancellationToken));
    }

    public async Task MarkWebPushSubscriptionFailureAsync(string endpoint, string failureReason, bool deactivate, CancellationToken cancellationToken)
    {
        const string sql = """
UPDATE dbo.WebPushSubscription
SET LastFailureUtc = SYSUTCDATETIME(),
    LastFailureReason = @FailureReason,
    UpdatedUtc = SYSUTCDATETIME(),
    IsActive = CASE WHEN @Deactivate = 1 THEN 0 ELSE IsActive END
WHERE Endpoint = @Endpoint;
""";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(
            new CommandDefinition(
                sql,
                new { Endpoint = endpoint, FailureReason = failureReason, Deactivate = deactivate },
                cancellationToken: cancellationToken));
    }

    private async Task ExecuteActionAsync(
        string storedProcedure,
        long notificationRecipientId,
        int userId,
        string? note,
        DateTime? postponedUntilUtc,
        object? extra,
        string? clientIp,
        string? userAgent,
        CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var parameters = new DynamicParameters();
        parameters.Add("NotificationRecipientId", notificationRecipientId);
        parameters.Add("UserId", userId);
        parameters.Add("Note", note);
        parameters.Add("PostponedUntilUtc", postponedUntilUtc);
        parameters.Add("ClientIp", clientIp);
        parameters.Add("UserAgent", userAgent);

        if (extra is not null)
        {
            foreach (var property in extra.GetType().GetProperties())
            {
                parameters.Add(property.Name, property.GetValue(extra));
            }
        }

        await connection.ExecuteAsync(new CommandDefinition(storedProcedure, parameters, commandType: CommandType.StoredProcedure, cancellationToken: cancellationToken));
    }

    private static NotificationListItemResponse MapListItem(NotificationListItemRow row)
        => new()
        {
            NotificationRecipientId = row.NotificationRecipientId,
            NotificationId = row.NotificationId,
            Title = row.Title,
            Message = row.Message,
            NotificationType = ParseNotificationType(row.NotificationType) ?? NotificationType.Normal,
            DeliveryStatus = ParseRecipientStatus(row.DeliveryStatus) ?? NotificationRecipientStatus.New,
            ActionComponentType = row.ActionComponentType,
            EntityType = row.EntityType,
            EntityId = row.EntityId,
            IsBlocking = row.IsBlocking,
            StartUtc = row.StartUtc,
            EndUtc = row.EndUtc,
            CreatedUtc = row.CreatedUtc,
            SeenUtc = row.SeenUtc,
            ClickedUtc = row.ClickedUtc,
            PostponedUntilUtc = row.PostponedUntilUtc,
            PayloadJson = row.PayloadJson
        };

    private static NotificationDetailResponse MapDetail(NotificationDetailRow row)
        => new()
        {
            NotificationRecipientId = row.NotificationRecipientId,
            NotificationId = row.NotificationId,
            Title = row.Title,
            Message = row.Message,
            NotificationType = ParseNotificationType(row.NotificationType) ?? NotificationType.Normal,
            DeliveryStatus = ParseRecipientStatus(row.DeliveryStatus) ?? NotificationRecipientStatus.New,
            ActionComponentType = row.ActionComponentType,
            EntityType = row.EntityType,
            EntityId = row.EntityId,
            PrioritySort = row.PrioritySort,
            IsBlocking = row.IsBlocking,
            StartUtc = row.StartUtc,
            EndUtc = row.EndUtc,
            CreatedUtc = row.CreatedUtc,
            SeenUtc = row.SeenUtc,
            ClickedUtc = row.ClickedUtc,
            ClosedUtc = row.ClosedUtc,
            ResolvedUtc = row.ResolvedUtc,
            PostponedUntilUtc = row.PostponedUntilUtc,
            LastActionCode = row.LastActionCode,
            LastActionNote = row.LastActionNote,
            PayloadJson = row.PayloadJson
        };

    private static NotificationType? ParseNotificationType(string? value)
        => Enum.TryParse<NotificationType>(value, true, out var parsed) ? parsed : null;

    private static NotificationRecipientStatus? ParseRecipientStatus(string? value)
        => Enum.TryParse<NotificationRecipientStatus>(value, true, out var parsed) ? parsed : null;
}
