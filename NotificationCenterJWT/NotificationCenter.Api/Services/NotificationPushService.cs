using Microsoft.AspNetCore.SignalR;
using NotificationCenter.Api.Hubs;
using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Services;

public sealed class NotificationPushService : INotificationPushService
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public NotificationPushService(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task PushRefreshAsync(IEnumerable<int> userIds, CancellationToken cancellationToken)
    {
        foreach (var userId in userIds.Distinct())
        {
            var group = NotificationHub.GetUserGroupName(userId);
            await _hubContext.Clients.Group(group).SendAsync(NotificationEventNames.SummaryChanged, cancellationToken);
            await _hubContext.Clients.Group(group).SendAsync(NotificationEventNames.ListChanged, cancellationToken);
            await _hubContext.Clients.Group(group).SendAsync(NotificationEventNames.BlockingChanged, cancellationToken);
        }
    }
}
