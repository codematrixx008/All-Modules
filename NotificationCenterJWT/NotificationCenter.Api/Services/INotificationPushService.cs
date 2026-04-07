namespace NotificationCenter.Api.Services;

public interface INotificationPushService
{
    Task PushRefreshAsync(IEnumerable<int> userIds, CancellationToken cancellationToken);
}
