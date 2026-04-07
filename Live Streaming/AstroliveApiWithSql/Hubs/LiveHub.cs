using Microsoft.AspNetCore.SignalR;
using AstroLive.Api.Repositories;
using AstroLive.Api.Services;

namespace AstroLive.Api.Hubs;

public class LiveHub : Hub
{
    private readonly ILivePresenceService _presence;
    private readonly ILiveSessionRepository _sessions;
    private readonly ILiveSessionEventRepository _events;

    public LiveHub(ILivePresenceService presence, ILiveSessionRepository sessions, ILiveSessionEventRepository events)
    {
        _presence = presence;
        _sessions = sessions;
        _events = events;
    }

    public async Task JoinLive(int liveSessionId, string role, string displayName)
    {
        var session = await _sessions.GetSessionRecordAsync(liveSessionId);
        if (session == null || session.Status != "Live")
        {
            throw new HubException("Live session not active");
        }

        if (role == "host")
        {
            var existingHost = _presence.GetHostConnectionId(liveSessionId);
            if (existingHost != null && existingHost != Context.ConnectionId)
            {
                throw new HubException("Another host is already connected");
            }
        }

        _presence.AddParticipant(liveSessionId, Context.ConnectionId, role, displayName);
        await Groups.AddToGroupAsync(Context.ConnectionId, GroupName(liveSessionId));

        if (role == "host")
        {
            await _events.AddAsync(liveSessionId, "HostJoined", "host", displayName, "signalr");
        }

        await Clients.Group(GroupName(liveSessionId)).SendAsync("ChatReceived", new
        {
            Id = 0,
            LiveSessionId = liveSessionId,
            SenderName = "system",
            SenderRole = "system",
            Message = $"{displayName} joined",
            SentAtUtc = DateTime.UtcNow
        });

        await BroadcastViewerCount(liveSessionId);
    }

    public async Task LeaveLive(int liveSessionId)
    {
        var participant = _presence.GetParticipant(Context.ConnectionId);
        _presence.RemoveParticipant(Context.ConnectionId);
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, GroupName(liveSessionId));

        if (participant != null)
        {
            await Clients.Group(GroupName(liveSessionId)).SendAsync("ChatReceived", new
            {
                Id = 0,
                LiveSessionId = liveSessionId,
                SenderName = "system",
                SenderRole = "system",
                Message = $"{participant.DisplayName} left",
                SentAtUtc = DateTime.UtcNow
            });

            await BroadcastViewerCount(liveSessionId);
        }
    }

    public async Task SendChat(int liveSessionId, string senderName, string message)
    {
        var participant = _presence.GetParticipant(Context.ConnectionId);
        if (participant == null || participant.LiveSessionId != liveSessionId)
        {
            throw new HubException("Not connected to this live session");
        }

        var trimmed = message?.Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
        {
            return;
        }

        await Clients.Group(GroupName(liveSessionId)).SendAsync("ChatReceived", new
        {
            Id = 0,
            LiveSessionId = liveSessionId,
            SenderName = senderName,
            SenderRole = participant.Role,
            Message = trimmed,
            SentAtUtc = DateTime.UtcNow
        });
    }

    public Task SendTyping(int liveSessionId, string senderName)
    {
        var participant = _presence.GetParticipant(Context.ConnectionId);
        if (participant == null || participant.LiveSessionId != liveSessionId)
        {
            throw new HubException("Not connected to this live session");
        }

        return Clients.OthersInGroup(GroupName(liveSessionId)).SendAsync("UserTyping", new
        {
            liveSessionId,
            senderName,
            sentAtUtc = DateTime.UtcNow
        });
    }

    public async Task EndLive(int liveSessionId)
    {
        var participant = _presence.GetParticipant(Context.ConnectionId);
        if (participant?.Role != "host" || participant.LiveSessionId != liveSessionId)
        {
            throw new HubException("Only host can end the live");
        }

        var peakViewers = _presence.GetViewerCount(liveSessionId);
        await _sessions.MarkEndedAsync(liveSessionId, "HostEnded", peakViewers);
        await _events.AddAsync(liveSessionId, "Ended", "host", participant.DisplayName, "signalr", new { Reason = "HostEnded", PeakViewerCount = peakViewers });
        await Clients.Group(GroupName(liveSessionId)).SendAsync("LiveEnded", new { liveSessionId });
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var participant = _presence.GetParticipant(Context.ConnectionId);
        if (participant != null)
        {
            _presence.RemoveParticipant(Context.ConnectionId);

            await Clients.Group(GroupName(participant.LiveSessionId)).SendAsync("ChatReceived", new
            {
                Id = 0,
                LiveSessionId = participant.LiveSessionId,
                SenderName = "system",
                SenderRole = "system",
                Message = $"{participant.DisplayName} left",
                SentAtUtc = DateTime.UtcNow
            });

            await BroadcastViewerCount(participant.LiveSessionId);

            if (participant.Role == "host")
            {
                var peakViewers = _presence.GetViewerCount(participant.LiveSessionId);
                await _sessions.MarkEndedAsync(participant.LiveSessionId, "HostDisconnected", peakViewers);
                await _events.AddAsync(participant.LiveSessionId, "Ended", "system", participant.DisplayName, "signalr", new { Reason = "HostDisconnected", PeakViewerCount = peakViewers });

                await Clients.Group(GroupName(participant.LiveSessionId)).SendAsync("LiveEnded", new
                {
                    liveSessionId = participant.LiveSessionId
                });
            }
        }

        await base.OnDisconnectedAsync(exception);
    }

    private async Task BroadcastViewerCount(int liveSessionId)
    {
        var viewerCount = _presence.GetViewerCount(liveSessionId);
        await _sessions.UpdatePeakViewerCountAsync(liveSessionId, viewerCount);
        await Clients.Group(GroupName(liveSessionId)).SendAsync("ViewerCountUpdated", new
        {
            liveSessionId,
            viewerCount
        });
    }

    private static string GroupName(int liveSessionId) => $"live:{liveSessionId}";
}
