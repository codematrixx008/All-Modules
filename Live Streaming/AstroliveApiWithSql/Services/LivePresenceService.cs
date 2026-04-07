using System.Collections.Concurrent;

namespace AstroLive.Api.Services;

public class LivePresenceService : ILivePresenceService
{
    private readonly ConcurrentDictionary<int, ConcurrentDictionary<string, LiveParticipant>> _sessionParticipants = new();
    private readonly ConcurrentDictionary<string, LiveParticipant> _participantsByConnection = new();

    public void AddParticipant(int liveSessionId, string connectionId, string role, string displayName)
    {
        var participant = new LiveParticipant(liveSessionId, connectionId, role, displayName);
        var room = _sessionParticipants.GetOrAdd(liveSessionId, _ => new ConcurrentDictionary<string, LiveParticipant>());
        room[connectionId] = participant;
        _participantsByConnection[connectionId] = participant;
    }

    public void RemoveParticipant(string connectionId)
    {
        if (!_participantsByConnection.TryRemove(connectionId, out var participant))
        {
            return;
        }

        if (_sessionParticipants.TryGetValue(participant.LiveSessionId, out var room))
        {
            room.TryRemove(connectionId, out _);
            if (room.IsEmpty)
            {
                _sessionParticipants.TryRemove(participant.LiveSessionId, out _);
            }
        }
    }

    public IReadOnlyCollection<LiveParticipant> GetParticipants(int liveSessionId)
    {
        if (!_sessionParticipants.TryGetValue(liveSessionId, out var room))
        {
            return Array.Empty<LiveParticipant>();
        }

        return room.Values.ToList();
    }

    public int GetViewerCount(int liveSessionId)
    {
        return GetParticipants(liveSessionId).Count(x => x.Role == "viewer");
    }

    public string? GetHostConnectionId(int liveSessionId)
    {
        return GetParticipants(liveSessionId).FirstOrDefault(x => x.Role == "host")?.ConnectionId;
    }

    public LiveParticipant? GetParticipant(string connectionId)
    {
        _participantsByConnection.TryGetValue(connectionId, out var participant);
        return participant;
    }

    public IReadOnlyDictionary<int, int> GetViewerCountsForActiveSessions(IEnumerable<int> sessionIds)
    {
        return sessionIds.Distinct().ToDictionary(id => id, GetViewerCount);
    }
}
