namespace NotificationCenter.Api.Contracts.Responses;

public sealed class DemoLoginUserResponse
{
    public int UserId { get; init; }
    public string UserName { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public IReadOnlyList<string> RoleNames { get; init; } = Array.Empty<string>();
}
