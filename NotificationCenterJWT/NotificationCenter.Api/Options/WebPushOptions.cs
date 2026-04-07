namespace NotificationCenter.Api.Options;

public sealed class WebPushOptions
{
    public const string SectionName = "WebPush";

    public string Subject { get; init; } = "mailto:admin@example.com";
    public string PublicKey { get; init; } = string.Empty;
    public string PrivateKey { get; init; } = string.Empty;
    public bool Enabled { get; init; } = true;
}
