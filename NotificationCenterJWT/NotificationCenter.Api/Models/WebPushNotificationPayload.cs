namespace NotificationCenter.Api.Models;

public sealed class WebPushNotificationPayload
{
    public string Title { get; init; } = string.Empty;
    public string Message { get; init; } = string.Empty;
    public string NotificationType { get; init; } = "Normal";
    public string? EntityType { get; init; }
    public string? EntityId { get; init; }
    public bool IsBlocking { get; init; }
    public string? ActionUrl { get; init; }
}
