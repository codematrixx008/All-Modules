namespace AstroLive.Api.Models;

public class AstrologerSummaryDto
{
    public int Id { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string Expertise { get; set; } = string.Empty;
    public string AvatarUrl { get; set; } = string.Empty;
    public string BioShort { get; set; } = string.Empty;
}

public class LiveSessionListItemResponse
{
    public int Id { get; set; }
    public string PublicId { get; set; } = string.Empty;
    public int AstrologerId { get; set; }
    public string AstrologerName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime? StartedAtUtc { get; set; }
    public int ViewerCount { get; set; }
    public string MediaRoomName { get; set; } = string.Empty;
    public bool ChatEnabled { get; set; }
    public AstrologerSummaryDto Astrologer { get; set; } = new();
}

public class LiveSessionDetailResponse : LiveSessionListItemResponse
{
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public string? EndedReason { get; set; }
}

public class LiveMediaJoinResponse : LiveSessionDetailResponse
{
    public int LiveSessionId { get; set; }
    public string LiveKitUrl { get; set; } = string.Empty;
    public string Token { get; set; } = string.Empty;
}

public class StartLiveRequest
{
    public int AstrologerId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}

public class JoinLiveRequest
{
    public string DisplayName { get; set; } = string.Empty;
}

public class ChatMessageDto
{
    public int Id { get; set; }
    public int LiveSessionId { get; set; }
    public string SenderName { get; set; } = string.Empty;
    public string SenderRole { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public DateTime SentAtUtc { get; set; }
}
