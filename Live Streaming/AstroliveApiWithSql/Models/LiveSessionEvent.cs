namespace AstroLive.Api.Models;

public class LiveSessionEvent
{
    public long Id { get; set; }
    public int LiveSessionId { get; set; }
    public string EventType { get; set; } = string.Empty;
    public DateTime EventAtUtc { get; set; }
    public int? ActorUserId { get; set; }
    public string ActorRole { get; set; } = string.Empty;
    public string ActorName { get; set; } = string.Empty;
    public string Source { get; set; } = string.Empty;
    public string? PayloadJson { get; set; }
}
