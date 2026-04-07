namespace NotificationCenter.Api.Data;

public sealed class AuthUserRow
{
    public int UserId { get; init; }
    public string UserName { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string? RoleName { get; init; }
}
