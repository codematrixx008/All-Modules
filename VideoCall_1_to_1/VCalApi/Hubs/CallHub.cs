using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace VCalApi.Hubs;

public class CallHub : Hub
{
    private static readonly ConcurrentDictionary<string, HashSet<string>> Rooms = new();
    private static readonly ConcurrentDictionary<string, string> Roles = new();
    private static readonly ConcurrentDictionary<string, bool> AstrologerBusy = new();
    private static readonly ConcurrentDictionary<int, HashSet<string>> AstrologerConnections = new();
    private static readonly ConcurrentDictionary<string, int> ConnectionAstrologers = new();
    private static readonly ConcurrentDictionary<int, HashSet<string>> ConsumerConnections = new();
    private static readonly ConcurrentDictionary<string, int> ConnectionConsumers = new();
    private static readonly ConcurrentDictionary<string, string> PendingAcceptedCalls = new();

    public static IReadOnlyList<string> GetAstrologerConnectionIds(int astrologerId)
    {
        if (!AstrologerConnections.TryGetValue(astrologerId, out var users))
        {
            return Array.Empty<string>();
        }

        lock (users)
        {
            return users.ToList();
        }
    }

    public static bool IsAstrologerOnline(int astrologerId) =>
        GetAstrologerConnectionIds(astrologerId).Count > 0;

    public static IReadOnlyList<string> GetConsumerConnectionIds(int consumerId)
    {
        if (!ConsumerConnections.TryGetValue(consumerId, out var users))
        {
            return Array.Empty<string>();
        }

        lock (users)
        {
            return users.ToList();
        }
    }

    public static bool IsAstrologerBusy(int astrologerId)
    {
        var connections = GetAstrologerConnectionIds(astrologerId);
        if (connections.Count == 0)
        {
            return false;
        }

        foreach (var connectionId in connections)
        {
            if (AstrologerBusy.TryGetValue(connectionId, out var busy) && busy)
            {
                return true;
            }
        }

        return false;
    }

    public async Task RegisterAstrologer(int astrologerId)
    {
        var users = AstrologerConnections.GetOrAdd(astrologerId, _ => new HashSet<string>());

        lock (users)
        {
            users.Add(Context.ConnectionId);
        }

        Roles[Context.ConnectionId] = "astrologer";
        ConnectionAstrologers[Context.ConnectionId] = astrologerId;
        AstrologerBusy[Context.ConnectionId] = false;

        await Clients.Caller.SendAsync("AstrologerRegistered", astrologerId);
    }

    public async Task RegisterConsumer(int consumerId)
    {
        var users = ConsumerConnections.GetOrAdd(consumerId, _ => new HashSet<string>());

        lock (users)
        {
            users.Add(Context.ConnectionId);
        }

        Roles[Context.ConnectionId] = "consumer";
        ConnectionConsumers[Context.ConnectionId] = consumerId;

        await Clients.Caller.SendAsync("ConsumerRegistered", consumerId);
    }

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

        if (role == "consumer" && PendingAcceptedCalls.TryRemove(roomId, out var astrologerConnectionId))
        {
            await Clients.Client(Context.ConnectionId)
                .SendAsync("CallAccepted", astrologerConnectionId);
        }
    }

    public async Task AcceptCall(string roomId)
    {
        if (!Rooms.TryGetValue(roomId, out var users))
        {
            return;
        }

        string? consumerConnectionId = null;

        lock (users)
        {
            foreach (var connId in users)
            {
                if (Roles.TryGetValue(connId, out var role) && role == "consumer")
                {
                    consumerConnectionId = connId;
                    break;
                }
            }
        }

        if (consumerConnectionId is null)
        {
            PendingAcceptedCalls[roomId] = Context.ConnectionId;
            return;
        }

        AstrologerBusy[Context.ConnectionId] = true;

        await Clients.Client(consumerConnectionId)
            .SendAsync("CallAccepted", Context.ConnectionId);
    }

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

    public async Task AstrologerReady(string roomId)
    {
        if (!Rooms.TryGetValue(roomId, out var users))
        {
            return;
        }

        string? consumerConnectionId = null;

        lock (users)
        {
            foreach (var connId in users)
            {
                if (Roles.TryGetValue(connId, out var role) && role == "consumer")
                {
                    consumerConnectionId = connId;
                    break;
                }
            }
        }

        if (consumerConnectionId is null)
        {
            return;
        }

        await Clients.Client(consumerConnectionId)
            .SendAsync("AstrologerReady", Context.ConnectionId);
    }

    public async Task SendParticipantState(string roomId, string kind, bool isEnabled)
    {
        await Clients.OthersInGroup(roomId)
            .SendAsync("ReceiveParticipantState", new
            {
                kind,
                isEnabled,
                from = Context.ConnectionId
            });
    }

    public async Task SendChatMessage(string roomId, string senderName, string message)
    {
        await Clients.Group(roomId)
            .SendAsync("ReceiveChatMessage", new
            {
                senderName,
                message,
                sentAt = DateTime.UtcNow
            });
    }

    public async Task EndCall(string roomId)
    {
        if (Rooms.TryGetValue(roomId, out var users))
        {
            lock (users)
            {
                foreach (var connId in users)
                {
                    if (Roles.TryGetValue(connId, out var role) && role == "astrologer")
                    {
                        AstrologerBusy[connId] = false;
                    }
                }
            }
        }

        await Clients.Group(roomId).SendAsync("CallEnded");
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        Roles.TryRemove(Context.ConnectionId, out _);
        AstrologerBusy.TryRemove(Context.ConnectionId, out _);

        if (ConnectionAstrologers.TryRemove(Context.ConnectionId, out var astrologerId)
            && AstrologerConnections.TryGetValue(astrologerId, out var astrologerUsers))
        {
            lock (astrologerUsers)
            {
                astrologerUsers.Remove(Context.ConnectionId);
            }
        }

        if (ConnectionConsumers.TryRemove(Context.ConnectionId, out var consumerId)
            && ConsumerConnections.TryGetValue(consumerId, out var consumerUsers))
        {
            lock (consumerUsers)
            {
                consumerUsers.Remove(Context.ConnectionId);
            }
        }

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
