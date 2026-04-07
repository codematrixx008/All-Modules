using Dapper;
using AstroLive.Api.Models;

namespace AstroLive.Api.Repositories;

public class AstrologerRepository : IAstrologerRepository
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public AstrologerRepository(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    public async Task<IReadOnlyList<AstrologerProfile>> GetAllAsync()
    {
        const string sql = @"
SELECT Id, DisplayName, Expertise, AvatarUrl, BioShort, IsActive, CreatedAtUtc, UpdatedAtUtc
FROM dbo.Astrologers
WHERE IsActive = 1
ORDER BY Id;";

        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<AstrologerProfile>(sql);
        return rows.ToList();
    }

    public async Task<AstrologerProfile?> GetByIdAsync(int id)
    {
        const string sql = @"
SELECT TOP (1) Id, DisplayName, Expertise, AvatarUrl, BioShort, IsActive, CreatedAtUtc, UpdatedAtUtc
FROM dbo.Astrologers
WHERE Id = @Id;";

        using var connection = _dbConnectionFactory.CreateConnection();
        return await connection.QuerySingleOrDefaultAsync<AstrologerProfile>(sql, new { Id = id });
    }
}
