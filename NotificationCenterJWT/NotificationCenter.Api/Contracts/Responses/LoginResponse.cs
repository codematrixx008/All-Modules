namespace NotificationCenter.Api.Contracts.Responses;

public sealed class LoginResponse
{
    public string AccessToken { get; init; } = string.Empty;
    public DateTime ExpiresAtUtc { get; init; }
    public CurrentUserResponse User { get; init; } = new();
}
