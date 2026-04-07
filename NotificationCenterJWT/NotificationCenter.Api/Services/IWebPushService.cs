using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Models;

namespace NotificationCenter.Api.Services;

public interface IWebPushService
{
    WebPushConfigurationResponse GetConfiguration();
    Task RegisterAsync(int userId, RegisterPushSubscriptionRequest request, string? clientIp, CancellationToken cancellationToken);
    Task UnregisterAsync(int userId, string endpoint, CancellationToken cancellationToken);
    Task SendToUsersAsync(IEnumerable<int> userIds, WebPushNotificationPayload payload, CancellationToken cancellationToken);
}
