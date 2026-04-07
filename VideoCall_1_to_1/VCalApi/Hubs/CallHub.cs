using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace VCalApi.Hubs;

public class CallHub : Hub
{
    // roomId -> set of connectionIds
    private static readonly ConcurrentDictionary<string, HashSet<string>> Rooms = new();

    // connectionId -> role
    private static readonly ConcurrentDictionary<string, string> Roles = new();

    // astrologer busy state
    private static readonly ConcurrentDictionary<string, bool> AstrologerBusy = new();

    /* ================= JOIN ROOM ================= */

    public async Task JoinRoom(string roomId, string role)
    {
        Roles[Context.ConnectionId] = role;

        var users = Rooms.GetOrAdd(roomId, _ => new HashSet<string>());

        lock (users)
        {
            users.Add(Context.ConnectionId);
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, roomId);

        if (role == "astrologer")
        {
            AstrologerBusy[Context.ConnectionId] = false;
        }

        Console.WriteLine($"{role} joined {roomId} ({Context.ConnectionId})");
    }

    /* ================= INITIATE CALL ================= */

    public async Task InitiateCall(string roomId)
    {
        if (!Rooms.TryGetValue(roomId, out var users))
            return;

        string? availableAstrologer = null;

        lock (users)
        {
            foreach (var connId in users)
            {
                if (Roles.TryGetValue(connId, out var role)
                    && role == "astrologer"
                    && AstrologerBusy.TryGetValue(connId, out var busy)
                    && !busy)
                {
                    availableAstrologer = connId;
                    break;
                }
            }
        }

        if (availableAstrologer != null)
        {
            AstrologerBusy[availableAstrologer] = true;

            await Clients.Client(availableAstrologer)
    .SendAsync("IncomingCall", Context.ConnectionId, roomId);
        }
        else
        {
            await Clients.Caller.SendAsync("AstrologerBusy");
        }
    }

    /* ================= ACCEPT CALL ================= */

    public async Task AcceptCall(string callerConnectionId)
    {
        await Clients.Client(callerConnectionId)
            .SendAsync("CallAccepted", Context.ConnectionId);
    }

    /* ================= WEBRTC SIGNALING ================= */

    public async Task SendOffer(object offer, string target)
    {
        await Clients.Client(target)
            .SendAsync("ReceiveOffer", new
            {
                offer,
                from = Context.ConnectionId
            });
    }

    public async Task SendAnswer(object answer, string target)
    {
        await Clients.Client(target)
            .SendAsync("ReceiveAnswer", answer);
    }

    public async Task SendIceCandidate(object candidate, string target)
    {
        await Clients.Client(target)
            .SendAsync("ReceiveIceCandidate", candidate);
    }

    /* ================= END CALL ================= */

    public async Task EndCall(string roomId)
    {
        if (Rooms.TryGetValue(roomId, out var users))
        {
            lock (users)
            {
                foreach (var connId in users)
                {
                    if (Roles.TryGetValue(connId, out var role)
                        && role == "astrologer")
                    {
                        AstrologerBusy[connId] = false;
                    }
                }
            }
        }

        await Clients.Group(roomId).SendAsync("CallEnded");
    }

    /* ================= DISCONNECT CLEANUP ================= */

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        Roles.TryRemove(Context.ConnectionId, out _);
        AstrologerBusy.TryRemove(Context.ConnectionId, out _);

        foreach (var room in Rooms)
        {
            lock (room.Value)
            {
                room.Value.Remove(Context.ConnectionId);
            }
        }

        await base.OnDisconnectedAsync(exception);
    }
}