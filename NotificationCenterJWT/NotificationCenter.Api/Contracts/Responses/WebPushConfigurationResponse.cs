namespace NotificationCenter.Api.Contracts.Responses;

public sealed class WebPushConfigurationResponse
{
    public bool Enabled { get; init; }
    public string PublicKey { get; init; } = string.Empty;
    public string Subject { get; init; } = string.Empty;
}
