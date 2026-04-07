namespace NotificationCenter.Api.Contracts.Requests;

public sealed class GenericNotificationActionRequest
{
    public string ActionCode { get; set; } = string.Empty;
    public string? Note { get; set; }
    public string? PayloadJson { get; set; }
}
