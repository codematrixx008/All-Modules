namespace NotificationCenter.Api.Contracts.Requests;

public sealed class PostponeNotificationRequest
{
    public DateTime PostponedUntilUtc { get; set; }
    public string? Note { get; set; }
}
