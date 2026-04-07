namespace NotificationCenter.Api.Contracts.Responses;

public sealed class AdminNotificationLookupsResponse
{
    public IReadOnlyList<AdminLookupUserResponse> Users { get; set; } = Array.Empty<AdminLookupUserResponse>();
    public IReadOnlyList<AdminLookupRoleResponse> Roles { get; set; } = Array.Empty<AdminLookupRoleResponse>();
}
