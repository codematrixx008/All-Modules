using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Contracts.Responses;

public sealed class NotificationSummaryResponse
{
    public int TotalVisibleCount { get; set; }
    public int UnreadCount { get; set; }
    public int NeedsActionCount { get; set; }
    public int PostponedCount { get; set; }
    public bool HasWarning { get; set; }
    public bool HasCritical { get; set; }
    public bool HasBlockingCritical { get; set; }
    public NotificationType? HighestSeverity { get; set; }
}
