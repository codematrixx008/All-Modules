using System.ComponentModel.DataAnnotations;

namespace NotificationCenter.Api.Contracts.Requests;

public sealed class RegisterPushSubscriptionRequest
{
    [Required]
    [MaxLength(1000)]
    public string Endpoint { get; init; } = string.Empty;

    [Required]
    [MaxLength(255)]
    public string P256dh { get; init; } = string.Empty;

    [Required]
    [MaxLength(255)]
    public string Auth { get; init; } = string.Empty;

    [MaxLength(200)]
    public string? DeviceName { get; init; }

    [MaxLength(100)]
    public string? BrowserName { get; init; }

    [MaxLength(500)]
    public string? UserAgent { get; init; }
}
