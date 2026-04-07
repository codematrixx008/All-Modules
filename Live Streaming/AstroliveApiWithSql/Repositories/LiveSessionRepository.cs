using Dapper;
using AstroLive.Api.Models;

namespace AstroLive.Api.Repositories;

internal sealed class LiveSessionQueryRow
{
    public int Id { get; set; }
    public string PublicId { get; set; } = string.Empty;
    public int AstrologerId { get; set; }
    public string AstrologerName { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime? StartedAtUtc { get; set; }
    public string MediaRoomName { get; set; } = string.Empty;
    public bool ChatEnabled { get; set; }
    public DateTime? CreatedAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public string? EndedReason { get; set; }
    public string AstrologerDisplayName { get; set; } = string.Empty;
    public string AstrologerExpertise { get; set; } = string.Empty;
    public string AstrologerAvatarUrl { get; set; } = string.Empty;
    public string AstrologerBioShort { get; set; } = string.Empty;
}

public class LiveSessionRepository : ILiveSessionRepository
{
    private readonly IDbConnectionFactory _dbConnectionFactory;

    public LiveSessionRepository(IDbConnectionFactory dbConnectionFactory)
    {
        _dbConnectionFactory = dbConnectionFactory;
    }

    public async Task<bool> HasOpenSessionForAstrologerAsync(int astrologerId)
    {
        const string sql = @"
SELECT CASE WHEN EXISTS (
    SELECT 1
    FROM dbo.LiveSessions
    WHERE AstrologerId = @AstrologerId
      AND Status IN ('Starting', 'Live')
) THEN CAST(1 AS bit) ELSE CAST(0 AS bit) END;";

        using var connection = _dbConnectionFactory.CreateConnection();
        return await connection.ExecuteScalarAsync<bool>(sql, new { AstrologerId = astrologerId });
    }

    public async Task<LiveSession> CreateAsync(AstrologerProfile astrologer, StartLiveRequest request, int? startedByUserId = null)
    {
        const string sql = @"
INSERT INTO dbo.LiveSessions
(
    PublicId,
    AstrologerId,
    StartedByUserId,
    AstrologerDisplayNameSnapshot,
    AstrologerExpertiseSnapshot,
    AstrologerAvatarUrlSnapshot,
    AstrologerBioShortSnapshot,
    Title,
    Description,
    Status,
    CreatedAtUtc,
    StartRequestedAtUtc,
    ActualStartedAtUtc,
    EndedAtUtc,
    EndedReason,
    PeakViewerCount,
    ChatEnabled,
    MediaProvider,
    MediaRoomName
)
OUTPUT INSERTED.Id
VALUES
(
    @PublicId,
    @AstrologerId,
    @StartedByUserId,
    @AstrologerDisplayNameSnapshot,
    @AstrologerExpertiseSnapshot,
    @AstrologerAvatarUrlSnapshot,
    @AstrologerBioShortSnapshot,
    @Title,
    @Description,
    @Status,
    @CreatedAtUtc,
    @StartRequestedAtUtc,
    @ActualStartedAtUtc,
    NULL,
    NULL,
    0,
    1,
    'LiveKit',
    @MediaRoomName
);";

        var now = DateTime.UtcNow;
        var session = new LiveSession
        {
            PublicId = Guid.NewGuid().ToString("N"),
            AstrologerId = astrologer.Id,
            StartedByUserId = startedByUserId,
            AstrologerDisplayNameSnapshot = astrologer.DisplayName,
            AstrologerExpertiseSnapshot = astrologer.Expertise,
            AstrologerAvatarUrlSnapshot = astrologer.AvatarUrl,
            AstrologerBioShortSnapshot = astrologer.BioShort,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Status = "Live",
            CreatedAtUtc = now,
            StartRequestedAtUtc = now,
            ActualStartedAtUtc = now,
            ChatEnabled = true,
            MediaProvider = "LiveKit"
        };
        session.MediaRoomName = $"live-astro-{session.AstrologerId}-session-{session.PublicId[..10]}";

        using var connection = _dbConnectionFactory.CreateConnection();
        var id = await connection.ExecuteScalarAsync<int>(sql, session);
        session.Id = id;
        return session;
    }

    public async Task<IReadOnlyList<LiveSessionListItemResponse>> GetActiveAsync(IReadOnlyDictionary<int, int> viewerCounts)
    {
        const string sql = @"
SELECT
    ls.Id,
    ls.PublicId,
    ls.AstrologerId,
    ls.AstrologerDisplayNameSnapshot AS AstrologerName,
    ls.Title,
    ls.Description,
    ls.Status,
    ls.ActualStartedAtUtc AS StartedAtUtc,
    ls.MediaRoomName,
    ls.ChatEnabled,
    CAST(NULL AS DATETIME2) AS CreatedAtUtc,
    CAST(NULL AS DATETIME2) AS EndedAtUtc,
    CAST(NULL AS NVARCHAR(120)) AS EndedReason,
    ls.AstrologerDisplayNameSnapshot AS AstrologerDisplayName,
    ls.AstrologerExpertiseSnapshot AS AstrologerExpertise,
    ls.AstrologerAvatarUrlSnapshot AS AstrologerAvatarUrl,
    ls.AstrologerBioShortSnapshot AS AstrologerBioShort
FROM dbo.LiveSessions ls
WHERE ls.Status = 'Live'
ORDER BY ls.ActualStartedAtUtc DESC, ls.Id DESC;";

        using var connection = _dbConnectionFactory.CreateConnection();
        var rows = await connection.QueryAsync<LiveSessionQueryRow>(sql);
        return rows.Select(row => new LiveSessionListItemResponse
        {
            Id = row.Id,
            PublicId = row.PublicId,
            AstrologerId = row.AstrologerId,
            AstrologerName = row.AstrologerName,
            Title = row.Title,
            Description = row.Description,
            Status = row.Status,
            StartedAtUtc = row.StartedAtUtc,
            ViewerCount = viewerCounts.TryGetValue(row.Id, out var count) ? count : 0,
            MediaRoomName = row.MediaRoomName,
            ChatEnabled = row.ChatEnabled,
            Astrologer = new AstrologerSummaryDto
            {
                Id = row.AstrologerId,
                DisplayName = row.AstrologerDisplayName,
                Expertise = row.AstrologerExpertise,
                AvatarUrl = row.AstrologerAvatarUrl,
                BioShort = row.AstrologerBioShort
            }
        }).ToList();
    }

    public async Task<LiveSessionDetailResponse?> GetByIdAsync(int id, int viewerCount)
    {
        const string sql = @"
SELECT TOP (1)
    ls.Id,
    ls.PublicId,
    ls.AstrologerId,
    ls.AstrologerDisplayNameSnapshot AS AstrologerName,
    ls.Title,
    ls.Description,
    ls.Status,
    ls.ActualStartedAtUtc AS StartedAtUtc,
    ls.MediaRoomName,
    ls.ChatEnabled,
    ls.CreatedAtUtc,
    ls.EndedAtUtc,
    ls.EndedReason,
    ls.AstrologerDisplayNameSnapshot AS AstrologerDisplayName,
    ls.AstrologerExpertiseSnapshot AS AstrologerExpertise,
    ls.AstrologerAvatarUrlSnapshot AS AstrologerAvatarUrl,
    ls.AstrologerBioShortSnapshot AS AstrologerBioShort
FROM dbo.LiveSessions ls
WHERE ls.Id = @Id;";

        using var connection = _dbConnectionFactory.CreateConnection();
        var row = await connection.QuerySingleOrDefaultAsync<LiveSessionQueryRow>(sql, new { Id = id });
        if (row == null)
        {
            return null;
        }

        return new LiveSessionDetailResponse
        {
            Id = row.Id,
            PublicId = row.PublicId,
            AstrologerId = row.AstrologerId,
            AstrologerName = row.AstrologerName,
            Title = row.Title,
            Description = row.Description,
            Status = row.Status,
            StartedAtUtc = row.StartedAtUtc,
            ViewerCount = viewerCount,
            MediaRoomName = row.MediaRoomName,
            ChatEnabled = row.ChatEnabled,
            CreatedAtUtc = row.CreatedAtUtc ?? DateTime.UtcNow,
            EndedAtUtc = row.EndedAtUtc,
            EndedReason = row.EndedReason,
            Astrologer = new AstrologerSummaryDto
            {
                Id = row.AstrologerId,
                DisplayName = row.AstrologerDisplayName,
                Expertise = row.AstrologerExpertise,
                AvatarUrl = row.AstrologerAvatarUrl,
                BioShort = row.AstrologerBioShort
            }
        };
    }

    public async Task<LiveSession?> GetSessionRecordAsync(int id)
    {
        const string sql = @"
SELECT TOP (1)
    Id,
    PublicId,
    AstrologerId,
    StartedByUserId,
    AstrologerDisplayNameSnapshot,
    AstrologerExpertiseSnapshot,
    AstrologerAvatarUrlSnapshot,
    AstrologerBioShortSnapshot,
    Title,
    Description,
    Status,
    CreatedAtUtc,
    StartRequestedAtUtc,
    ActualStartedAtUtc,
    EndedAtUtc,
    EndedReason,
    PeakViewerCount,
    ChatEnabled,
    MediaProvider,
    MediaRoomName
FROM dbo.LiveSessions
WHERE Id = @Id;";

        using var connection = _dbConnectionFactory.CreateConnection();
        return await connection.QuerySingleOrDefaultAsync<LiveSession>(sql, new { Id = id });
    }

    public async Task MarkEndedAsync(int id, string endedReason, int peakViewerCount)
    {
        const string sql = @"
UPDATE dbo.LiveSessions
SET Status = 'Ended',
    EndedAtUtc = COALESCE(EndedAtUtc, SYSUTCDATETIME()),
    EndedReason = @EndedReason,
    PeakViewerCount = CASE WHEN PeakViewerCount < @PeakViewerCount THEN @PeakViewerCount ELSE PeakViewerCount END
WHERE Id = @Id;";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(sql, new { Id = id, EndedReason = endedReason, PeakViewerCount = peakViewerCount });
    }

    public async Task UpdatePeakViewerCountAsync(int id, int peakViewerCount)
    {
        const string sql = @"
UPDATE dbo.LiveSessions
SET PeakViewerCount = CASE WHEN PeakViewerCount < @PeakViewerCount THEN @PeakViewerCount ELSE PeakViewerCount END
WHERE Id = @Id;";

        using var connection = _dbConnectionFactory.CreateConnection();
        await connection.ExecuteAsync(sql, new { Id = id, PeakViewerCount = peakViewerCount });
    }
}
