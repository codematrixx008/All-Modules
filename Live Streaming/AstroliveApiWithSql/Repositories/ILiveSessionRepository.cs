using AstroLive.Api.Models;

namespace AstroLive.Api.Repositories;

public interface ILiveSessionRepository
{
    Task<bool> HasOpenSessionForAstrologerAsync(int astrologerId);
    Task<LiveSession> CreateAsync(AstrologerProfile astrologer, StartLiveRequest request, int? startedByUserId = null);
    Task<IReadOnlyList<LiveSessionListItemResponse>> GetActiveAsync(IReadOnlyDictionary<int, int> viewerCounts);
    Task<LiveSessionDetailResponse?> GetByIdAsync(int id, int viewerCount);
    Task<LiveSession?> GetSessionRecordAsync(int id);
    Task MarkEndedAsync(int id, string endedReason, int peakViewerCount);
    Task UpdatePeakViewerCountAsync(int id, int peakViewerCount);
}
