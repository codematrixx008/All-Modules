using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Contracts.Responses;

public sealed class NotificationDetailResponse
{
    public long NotificationRecipientId { get; set; }
    public long NotificationId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public NotificationType NotificationType { get; set; }
    public NotificationRecipientStatus DeliveryStatus { get; set; }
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
