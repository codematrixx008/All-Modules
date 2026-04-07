namespace NotificationCenter.Api.Contracts.Responses;

public sealed class AdminLookupRoleResponse
{
    public string RoleName { get; set; } = string.Empty;
    public int UserCount { get; set; }
}
