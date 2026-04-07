namespace NotificationCenter.Api.Data;

public sealed class NotificationSummaryRow
{
    public int TotalVisibleCount { get; set; }
    public int UnreadCount { get; set; }
    public int NeedsActionCount { get; set; }
    public int PostponedCount { get; set; }
    public bool HasWarning { get; set; }
    public bool HasCritical { get; set; }
    public bool HasBlockingCritical { get; set; }
    public string? HighestSeverity { get; set; }
}

public sealed class NotificationListItemRow
{
    public long NotificationRecipientId { get; set; }
    public long NotificationId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string NotificationType { get; set; } = string.Empty;
    public string DeliveryStatus { get; set; } = string.Empty;
    public string ActionComponentType { get; set; } = string.Empty;
    public string? EntityType { get; set; }
    public string? EntityId { get; set; }
    public bool IsBlocking { get; set; }
    public DateTime StartUtc { get; set; }
    public DateTime? EndUtc { get; set; }
    public DateTime CreatedUtc { get; set; }
    public DateTime? SeenUtc { get; set; }
    public DateTime? ClickedUtc { get; set; }
    public DateTime? PostponedUntilUtc { get; set; }
    public string? PayloadJson { get; set; }
}

public sealed class NotificationDetailRow
{
    public long NotificationRecipientId { get; set; }
    public long NotificationId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string NotificationType { get; set; } = string.Empty;
    public string DeliveryStatus { get; set; } = string.Empty;
    public string ActionComponentType { get; set; } = string.Empty;
    public string? EntityType { get; set; }
    public string? EntityId { get; set; }
    public int PrioritySort { get; set; }
    public bool IsBlocking { get; set; }
    public DateTime StartUtc { get; set; }
    public DateTime? EndUtc { get; set; }
    public DateTime CreatedUtc { get; set; }
    public DateTime? SeenUtc { get; set; }
    public DateTime? ClickedUtc { get; set; }
    public DateTime? ClosedUtc { get; set; }
    public DateTime? ResolvedUtc { get; set; }
    public DateTime? PostponedUntilUtc { get; set; }
    public string? LastActionCode { get; set; }
    public string? LastActionNote { get; set; }
    public string? PayloadJson { get; set; }
}


public sealed class AdminLookupUserRow
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string? RoleName { get; set; }
}

public sealed class AdminLookupRoleRow
{
    public string RoleName { get; set; } = string.Empty;
    public int UserCount { get; set; }
}


public sealed class WebPushSubscriptionRow
{
    public long WebPushSubscriptionId { get; set; }
    public int UserId { get; set; }
    public string Endpoint { get; set; } = string.Empty;
    public string P256dh { get; set; } = string.Empty;
    public string Auth { get; set; } = string.Empty;
    public string? DeviceName { get; set; }
    public string? BrowserName { get; set; }
    public string? UserAgent { get; set; }
}
