using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Extensions;
using NotificationCenter.Api.Infrastructure.CurrentUser;
using NotificationCenter.Api.Models;
using NotificationCenter.Api.Services;

namespace NotificationCenter.Api.Controllers;

[ApiController]
[Authorize]
[Route("notifications")]
public sealed class NotificationsController : ControllerBase
{
    private readonly ICurrentUserAccessor _currentUserAccessor;
    private readonly INotificationService _notificationService;

    public NotificationsController(ICurrentUserAccessor currentUserAccessor, INotificationService notificationService)
    {
        _currentUserAccessor = currentUserAccessor;
        _notificationService = notificationService;
    }

    [HttpGet("my/summary")]
    public async Task<ActionResult<NotificationSummaryResponse>> GetMySummary(CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var result = await _notificationService.GetSummaryAsync(currentUser.UserId, cancellationToken);
        return Ok(result);
    }

    [HttpGet("my/list")]
    public async Task<ActionResult<IReadOnlyList<NotificationListItemResponse>>> GetMyList(
        [FromQuery] string bucket = "Inbox",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();

        if (!Enum.TryParse<NotificationListBucket>(bucket, true, out var parsedBucket))
        {
            parsedBucket = NotificationListBucket.Inbox;
        }

        var result = await _notificationService.GetListAsync(
            currentUser.UserId,
            parsedBucket,
            page < 1 ? 1 : page,
            pageSize < 1 ? 20 : pageSize,
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("my/blocking-active")]
    public async Task<ActionResult<NotificationDetailResponse>> GetMyBlockingActive(CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var result = await _notificationService.GetBlockingActiveAsync(currentUser.UserId, cancellationToken);
        if (result is null)
        {
            return NoContent();
        }

        return Ok(result);
    }

    [HttpGet("{notificationRecipientId:long}")]
    public async Task<ActionResult<NotificationDetailResponse>> GetDetail(long notificationRecipientId, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var result = await _notificationService.GetDetailAsync(notificationRecipientId, currentUser.UserId, cancellationToken);

        if (result is null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    [HttpPost("{notificationRecipientId:long}/seen")]
    public async Task<ActionResult<NotificationActionResultResponse>> MarkSeen(long notificationRecipientId, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _notificationService.MarkSeenAsync(notificationRecipientId, currentUser.UserId, null, HttpContext.GetClientIp(), HttpContext.GetUserAgent(), cancellationToken);

        return Ok(new NotificationActionResultResponse
        {
            NotificationRecipientId = notificationRecipientId,
            Status = "Seen",
            Message = "Notification marked as seen."
        });
    }

    [HttpPost("{notificationRecipientId:long}/clicked")]
    public async Task<ActionResult<NotificationActionResultResponse>> MarkClicked(long notificationRecipientId, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _notificationService.MarkClickedAsync(notificationRecipientId, currentUser.UserId, null, HttpContext.GetClientIp(), HttpContext.GetUserAgent(), cancellationToken);

        return Ok(new NotificationActionResultResponse
        {
            NotificationRecipientId = notificationRecipientId,
            Status = "Clicked",
            Message = "Notification click registered."
        });
    }

    [HttpPost("{notificationRecipientId:long}/close")]
    public async Task<ActionResult<NotificationActionResultResponse>> Close(long notificationRecipientId, [FromBody] Contracts.Requests.CloseNotificationRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _notificationService.CloseAsync(notificationRecipientId, currentUser.UserId, request.Note, HttpContext.GetClientIp(), HttpContext.GetUserAgent(), cancellationToken);

        return Ok(new NotificationActionResultResponse
        {
            NotificationRecipientId = notificationRecipientId,
            Status = "Closed",
            Message = "Notification closed."
        });
    }

    [HttpPost("{notificationRecipientId:long}/postpone")]
    public async Task<ActionResult<NotificationActionResultResponse>> Postpone(long notificationRecipientId, [FromBody] Contracts.Requests.PostponeNotificationRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _notificationService.PostponeAsync(notificationRecipientId, currentUser.UserId, request.PostponedUntilUtc, request.Note, HttpContext.GetClientIp(), HttpContext.GetUserAgent(), cancellationToken);

        return Ok(new NotificationActionResultResponse
        {
            NotificationRecipientId = notificationRecipientId,
            Status = "Postponed",
            Message = "Notification postponed."
        });
    }

    [HttpPost("{notificationRecipientId:long}/resolve")]
    public async Task<ActionResult<NotificationActionResultResponse>> Resolve(long notificationRecipientId, [FromBody] Contracts.Requests.ResolveNotificationRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _notificationService.ResolveAsync(notificationRecipientId, currentUser.UserId, request.Note, HttpContext.GetClientIp(), HttpContext.GetUserAgent(), cancellationToken);

        return Ok(new NotificationActionResultResponse
        {
            NotificationRecipientId = notificationRecipientId,
            Status = "Resolved",
            Message = "Notification resolved."
        });
    }

    [HttpPost("{notificationRecipientId:long}/action")]
    public async Task<ActionResult<NotificationActionResultResponse>> GenericAction(long notificationRecipientId, [FromBody] Contracts.Requests.GenericNotificationActionRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _notificationService.GenericActionAsync(notificationRecipientId, currentUser.UserId, request.ActionCode, request.Note, request.PayloadJson, HttpContext.GetClientIp(), HttpContext.GetUserAgent(), cancellationToken);

        return Ok(new NotificationActionResultResponse
        {
            NotificationRecipientId = notificationRecipientId,
            Status = request.ActionCode,
            Message = "Notification action recorded."
        });
    }
}
