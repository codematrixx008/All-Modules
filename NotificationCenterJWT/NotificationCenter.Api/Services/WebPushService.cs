using System.Text.Json;
using Microsoft.Extensions.Options;
using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Data;
using NotificationCenter.Api.Models;
using NotificationCenter.Api.Options;
using WebPush;

namespace NotificationCenter.Api.Services;

public sealed class WebPushService : IWebPushService
{
    private readonly INotificationRepository _notificationRepository;
    private readonly WebPushOptions _options;
    private readonly VapidDetails? _vapidDetails;

    public WebPushService(
        INotificationRepository notificationRepository,
        IOptions<WebPushOptions> options)
    {
        _notificationRepository = notificationRepository;
        _options = options.Value;

        if (IsConfigured(_options))
        {
            _vapidDetails = new VapidDetails(_options.Subject, _options.PublicKey, _options.PrivateKey);
        }
    }

    public WebPushConfigurationResponse GetConfiguration()
        => new()
        {
            Enabled = _options.Enabled && IsConfigured(_options),
            PublicKey = _options.PublicKey,
            Subject = _options.Subject
        };

    public Task RegisterAsync(int userId, RegisterPushSubscriptionRequest request, string? clientIp, CancellationToken cancellationToken)
        => _notificationRepository.UpsertWebPushSubscriptionAsync(userId, request, clientIp, cancellationToken);

    public Task UnregisterAsync(int userId, string endpoint, CancellationToken cancellationToken)
        => _notificationRepository.DeactivateWebPushSubscriptionAsync(userId, endpoint, cancellationToken);

    public async Task SendToUsersAsync(IEnumerable<int> userIds, WebPushNotificationPayload payload, CancellationToken cancellationToken)
    {
        if (!_options.Enabled || _vapidDetails is null)
        {
            return;
        }

        var subscriptions = await _notificationRepository.GetActiveWebPushSubscriptionsAsync(userIds, cancellationToken);
        if (subscriptions.Count == 0)
        {
            return;
        }

        var serializedPayload = JsonSerializer.Serialize(new
        {
            title = payload.Title,
            message = payload.Message,
            notificationType = payload.NotificationType,
            entityType = payload.EntityType,
            entityId = payload.EntityId,
            isBlocking = payload.IsBlocking,
            actionUrl = payload.ActionUrl,
            tag = BuildTag(payload)
        });

        var client = new WebPushClient();

        foreach (var subscriptionRow in subscriptions)
        {
            try
            {
                var subscription = new PushSubscription(
                    subscriptionRow.Endpoint,
                    subscriptionRow.P256dh,
                    subscriptionRow.Auth);

                await client.SendNotificationAsync(subscription, serializedPayload, _vapidDetails, cancellationToken);
                await _notificationRepository.MarkWebPushSubscriptionSuccessAsync(subscriptionRow.Endpoint, cancellationToken);
            }
            catch (WebPushException ex)
            {
                var statusCode = (int)ex.StatusCode;
                var deactivate = statusCode == 404 || statusCode == 410;

                await _notificationRepository.MarkWebPushSubscriptionFailureAsync(
                    subscriptionRow.Endpoint,
                    $"HTTP {statusCode}: {ex.Message}",
                    deactivate,
                    cancellationToken);
            }
            catch (Exception ex)
            {
                await _notificationRepository.MarkWebPushSubscriptionFailureAsync(
                    subscriptionRow.Endpoint,
                    ex.Message,
                    false,
                    cancellationToken);
            }
        }
    }

    private static bool IsConfigured(WebPushOptions options)
        => !string.IsNullOrWhiteSpace(options.PublicKey)
           && !string.IsNullOrWhiteSpace(options.PrivateKey)
           && !string.IsNullOrWhiteSpace(options.Subject);

    private static string BuildTag(WebPushNotificationPayload payload)
    {
        if (!string.IsNullOrWhiteSpace(payload.EntityType) || !string.IsNullOrWhiteSpace(payload.EntityId))
        {
            return $"{payload.NotificationType}:{payload.EntityType}:{payload.EntityId}";
        }

        return $"{payload.NotificationType}:{payload.Title}";
    }
}
