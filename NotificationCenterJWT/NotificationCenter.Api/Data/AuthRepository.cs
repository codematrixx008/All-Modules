using Dapper;

namespace NotificationCenter.Api.Data;

public sealed class AuthRepository : IAuthRepository
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public AuthRepository(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    public async Task<IReadOnlyList<AuthUserRow>> GetActiveUserWithRolesByUserNameAsync(string userName, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<AuthUserRow>(new CommandDefinition(
            @"SELECT du.UserId, du.UserName, du.DisplayName, dur.RoleName
              FROM dbo.DemoUser du
              LEFT JOIN dbo.DemoUserRole dur ON dur.UserId = du.UserId
              WHERE du.IsActive = 1
                AND du.UserName = @UserName
              ORDER BY dur.RoleName;",
            new { UserName = userName },
            cancellationToken: cancellationToken));

        return rows.ToList();
    }

    public async Task<IReadOnlyList<AuthUserRow>> GetActiveUserWithRolesByUserIdAsync(int userId, CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<AuthUserRow>(new CommandDefinition(
            @"SELECT du.UserId, du.UserName, du.DisplayName, dur.RoleName
              FROM dbo.DemoUser du
              LEFT JOIN dbo.DemoUserRole dur ON dur.UserId = du.UserId
              WHERE du.IsActive = 1
                AND du.UserId = @UserId
              ORDER BY dur.RoleName;",
            new { UserId = userId },
            cancellationToken: cancellationToken));

        return rows.ToList();
    }

    public async Task<IReadOnlyList<AuthUserRow>> GetActiveUsersAsync(CancellationToken cancellationToken)
    {
        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<AuthUserRow>(new CommandDefinition(
            @"SELECT du.UserId, du.UserName, du.DisplayName, dur.RoleName
              FROM dbo.DemoUser du
              LEFT JOIN dbo.DemoUserRole dur ON dur.UserId = du.UserId
              WHERE du.IsActive = 1
              ORDER BY du.DisplayName, du.UserId, dur.RoleName;",
            cancellationToken: cancellationToken));

        return rows.ToList();
    }
}
