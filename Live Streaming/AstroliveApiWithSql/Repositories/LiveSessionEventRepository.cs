using System.Text.Json;
using Dapper;

namespace AstroLive.Api.Repositories;

public class LiveSessionEventRepository : ILiveSessionEventRepository
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public LiveSessionEventRepository(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    public async Task AddAsync(int liveSessionId, string eventType, string actorRole, string actorName, string source, object? payload = null, int? actorUserId = null)
    {
        const string sql = @"
INSERT INTO dbo.LiveSessionEvents
(
    LiveSessionId,
    EventType,
    EventAtUtc,
    ActorUserId,
    ActorRole,
    ActorName,
    Source,
    PayloadJson
)
VALUES
(
    @LiveSessionId,
    @EventType,
    SYSUTCDATETIME(),
    @ActorUserId,
    @ActorRole,
    @ActorName,
    @Source,
    @PayloadJson
);";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(sql, new
        {
            LiveSessionId = liveSessionId,
            EventType = eventType,
            ActorUserId = actorUserId,
            ActorRole = actorRole,
            ActorName = actorName,
            Source = source,
            PayloadJson = payload is null ? null : JsonSerializer.Serialize(payload)
        });
    }
}
