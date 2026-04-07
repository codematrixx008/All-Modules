namespace NotificationCenter.Api.Contracts.Responses;

public sealed class PushSubscriptionStatusResponse
{
    public bool Success { get; init; }
    public string Message { get; init; } = string.Empty;
}
