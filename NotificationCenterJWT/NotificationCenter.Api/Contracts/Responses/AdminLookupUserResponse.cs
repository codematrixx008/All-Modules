namespace NotificationCenter.Api.Contracts.Responses;

public sealed class AdminLookupUserResponse
{
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public IReadOnlyList<string> RoleNames { get; set; } = Array.Empty<string>();
}
