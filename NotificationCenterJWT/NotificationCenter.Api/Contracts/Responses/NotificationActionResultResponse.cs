namespace NotificationCenter.Api.Contracts.Responses;

public sealed class NotificationActionResultResponse
{
    public long NotificationRecipientId { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Message { get; set; }
}
