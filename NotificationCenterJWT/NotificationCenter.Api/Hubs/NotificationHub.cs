using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Security.Claims;

namespace NotificationCenter.Api.Hubs;

[Authorize]
public sealed class NotificationHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var (userId, roles) = ResolveCurrentConnection(Context);

        if (userId.HasValue)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GetUserGroupName(userId.Value));
        }

        foreach (var role in roles)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GetRoleGroupName(role));
        }

        await base.OnConnectedAsync();
    }

    public static string GetUserGroupName(int userId) => $"user:{userId}";
    public static string GetRoleGroupName(string roleName) => $"role:{roleName.Trim().ToLowerInvariant()}";

    private static (int? userId, List<string> roles) ResolveCurrentConnection(HubCallerContext context)
    {
        var user = context.User;

        var userIdValue = user?.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? user?.FindFirstValue("sub");

        int? userId = int.TryParse(userIdValue, out var parsed) ? parsed : null;

        var roles = user?.Claims
            .Where(c => c.Type == ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList()
            ?? new List<string>();

        return (userId, roles);
    }
}
