namespace NotificationCenter.Api.Infrastructure.CurrentUser;

public sealed class CurrentUserInfo
{
    public int UserId { get; init; }
    public string DisplayName { get; init; } = string.Empty;
    public IReadOnlyList<string> Roles { get; init; } = Array.Empty<string>();
}
