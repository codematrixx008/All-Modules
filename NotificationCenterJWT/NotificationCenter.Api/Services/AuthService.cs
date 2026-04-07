using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Data;

namespace NotificationCenter.Api.Services;

public sealed class AuthService : IAuthService
{
    private readonly IAuthRepository _authRepository;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly IConfiguration _configuration;

    public AuthService(IAuthRepository authRepository, IJwtTokenService jwtTokenService, IConfiguration configuration)
    {
        _authRepository = authRepository;
        _jwtTokenService = jwtTokenService;
        _configuration = configuration;
    }

    public async Task<LoginResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.UserName) || string.IsNullOrWhiteSpace(request.Password))
        {
            return null;
        }

        var sharedPassword = _configuration["DemoAuth:SharedPassword"] ?? string.Empty;
        if (string.IsNullOrWhiteSpace(sharedPassword) || !string.Equals(request.Password, sharedPassword, StringComparison.Ordinal))
        {
            return null;
        }

        var rows = await _authRepository.GetActiveUserWithRolesByUserNameAsync(request.UserName.Trim(), cancellationToken);
        var user = MapCurrentUser(rows);
        if (user is null)
        {
            return null;
        }

        var token = _jwtTokenService.CreateToken(user);
        return new LoginResponse
        {
            AccessToken = token.AccessToken,
            ExpiresAtUtc = token.ExpiresAtUtc,
            User = user
        };
    }

    public async Task<CurrentUserResponse?> GetCurrentUserAsync(int userId, CancellationToken cancellationToken)
    {
        var rows = await _authRepository.GetActiveUserWithRolesByUserIdAsync(userId, cancellationToken);
        return MapCurrentUser(rows);
    }

    public async Task<IReadOnlyList<DemoLoginUserResponse>> GetDemoUsersAsync(CancellationToken cancellationToken)
    {
        var rows = await _authRepository.GetActiveUsersAsync(cancellationToken);
        return rows
            .GroupBy(row => new { row.UserId, row.UserName, row.DisplayName })
            .Select(group => new DemoLoginUserResponse
            {
                UserId = group.Key.UserId,
                UserName = group.Key.UserName,
                DisplayName = group.Key.DisplayName,
                RoleNames = group
                    .Select(row => row.RoleName)
                    .Where(roleName => !string.IsNullOrWhiteSpace(roleName))
                    .Select(roleName => roleName!)
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .OrderBy(roleName => roleName, StringComparer.OrdinalIgnoreCase)
                    .ToList()
            })
            .OrderBy(user => user.DisplayName, StringComparer.OrdinalIgnoreCase)
            .ThenBy(user => user.UserId)
            .ToList();
    }

    private static CurrentUserResponse? MapCurrentUser(IReadOnlyList<AuthUserRow> rows)
    {
        var first = rows.FirstOrDefault();
        if (first is null)
        {
            return null;
        }

        return new CurrentUserResponse
        {
            UserId = first.UserId,
            UserName = first.UserName,
            DisplayName = first.DisplayName,
            RoleNames = rows
                .Select(row => row.RoleName)
                .Where(roleName => !string.IsNullOrWhiteSpace(roleName))
                .Select(roleName => roleName!)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .OrderBy(roleName => roleName, StringComparer.OrdinalIgnoreCase)
                .ToList()
        };
    }
}
