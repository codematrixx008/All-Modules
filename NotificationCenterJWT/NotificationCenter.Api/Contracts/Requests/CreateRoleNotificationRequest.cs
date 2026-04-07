using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Contracts.Requests;

public sealed class CreateRoleNotificationRequest
{
    public List<string> RoleNames { get; set; } = new();
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public NotificationType NotificationType { get; set; } = NotificationType.Normal;
    public string ActionComponentType { get; set; } = "AcknowledgementOnly";
    public string? EntityType { get; set; }
    public string? EntityId { get; set; }
    public int PrioritySort { get; set; }
    public bool IsBlocking { get; set; }
    public DateTime StartUtc { get; set; } = DateTime.UtcNow;
    public DateTime? EndUtc { get; set; }
    public string? PayloadJson { get; set; }
}
