using NotificationCenter.Api.Contracts.Responses;

namespace NotificationCenter.Api.Services;

public interface IJwtTokenService
{
    JwtTokenResult CreateToken(CurrentUserResponse user);
}

public sealed class JwtTokenResult
{
    public string AccessToken { get; init; } = string.Empty;
    public DateTime ExpiresAtUtc { get; init; }
}
