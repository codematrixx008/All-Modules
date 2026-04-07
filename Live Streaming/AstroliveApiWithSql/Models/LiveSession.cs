namespace AstroLive.Api.Models;

public class LiveSession
{
    public int Id { get; set; }
    public string PublicId { get; set; } = Guid.NewGuid().ToString("N");
    public int AstrologerId { get; set; }
    public int? StartedByUserId { get; set; }
    public string AstrologerDisplayNameSnapshot { get; set; } = string.Empty;
    public string AstrologerExpertiseSnapshot { get; set; } = string.Empty;
    public string AstrologerAvatarUrlSnapshot { get; set; } = string.Empty;
    public string AstrologerBioShortSnapshot { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime StartRequestedAtUtc { get; set; }
    public DateTime? ActualStartedAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public string? EndedReason { get; set; }
    public int PeakViewerCount { get; set; }
    public bool ChatEnabled { get; set; }
    public string MediaProvider { get; set; } = string.Empty;
    public string MediaRoomName { get; set; } = string.Empty;
}
