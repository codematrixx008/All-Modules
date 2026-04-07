namespace AstroLive.Api.Services;

public interface ILivePresenceService
{
    void AddParticipant(int liveSessionId, string connectionId, string role, string displayName);
    void RemoveParticipant(string connectionId);
    IReadOnlyCollection<LiveParticipant> GetParticipants(int liveSessionId);
    int GetViewerCount(int liveSessionId);
    string? GetHostConnectionId(int liveSessionId);
    LiveParticipant? GetParticipant(string connectionId);
    IReadOnlyDictionary<int, int> GetViewerCountsForActiveSessions(IEnumerable<int> sessionIds);
}

public record LiveParticipant(int LiveSessionId, string ConnectionId, string Role, string DisplayName);
