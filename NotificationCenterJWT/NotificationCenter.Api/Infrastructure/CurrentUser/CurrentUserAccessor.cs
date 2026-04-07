using System.Security.Claims;

namespace NotificationCenter.Api.Infrastructure.CurrentUser;

public sealed class CurrentUserAccessor : ICurrentUserAccessor
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserAccessor(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public CurrentUserInfo GetCurrentUser()
    {
        var context = _httpContextAccessor.HttpContext
            ?? throw new InvalidOperationException("HTTP context is not available.");

        var user = context.User;

        var userId = TryGetClaim(user, ClaimTypes.NameIdentifier)
            ?? TryGetClaim(user, "sub")
            ?? context.Request.Headers["X-Demo-UserId"].FirstOrDefault();

        if (!int.TryParse(userId, out var parsedUserId))
        {
            throw new InvalidOperationException(
                "Current user could not be resolved. Provide an authenticated claim or X-Demo-UserId header.");
        }

        var roleClaims = user.Claims
            .Where(c => c.Type == ClaimTypes.Role || c.Type == "role")
            .Select(c => c.Value)
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (roleClaims.Count == 0)
        {
            var demoRoles = context.Request.Headers["X-Demo-RoleNames"].FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(demoRoles))
            {
                roleClaims = demoRoles
                    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();
            }
        }

        var displayName = user.Identity?.Name
            ?? context.Request.Headers["X-Demo-UserName"].FirstOrDefault()
            ?? $"User {parsedUserId}";

        return new CurrentUserInfo
        {
            UserId = parsedUserId,
            DisplayName = displayName,
            Roles = roleClaims
        };
    }

    private static string? TryGetClaim(ClaimsPrincipal user, string claimType)
        => user.Claims.FirstOrDefault(c => c.Type == claimType)?.Value;
}
