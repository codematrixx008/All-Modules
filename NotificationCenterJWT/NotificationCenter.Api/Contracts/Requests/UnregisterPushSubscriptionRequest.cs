using System.ComponentModel.DataAnnotations;

namespace NotificationCenter.Api.Contracts.Requests;

public sealed class UnregisterPushSubscriptionRequest
{
    [Required]
    [MaxLength(1000)]
    public string Endpoint { get; init; } = string.Empty;
}
