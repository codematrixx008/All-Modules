using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Infrastructure.CurrentUser;
using NotificationCenter.Api.Services;

namespace NotificationCenter.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("admin/notifications")]
public sealed class AdminNotificationsController : ControllerBase
{
    private readonly ICurrentUserAccessor _currentUserAccessor;
    private readonly INotificationService _notificationService;

    public AdminNotificationsController(ICurrentUserAccessor currentUserAccessor, INotificationService notificationService)
    {
        _currentUserAccessor = currentUserAccessor;
        _notificationService = notificationService;
    }

    [HttpGet("lookups")]
    public async Task<ActionResult<object>> GetLookups(CancellationToken cancellationToken)
    {
        var response = await _notificationService.GetAdminLookupsAsync(cancellationToken);
        return Ok(response);
    }

    [HttpPost("dummy/user")]
    public async Task<ActionResult<object>> CreateForUsers([FromBody] CreateUserNotificationRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var affectedUsers = await _notificationService.CreateForUsersAsync(request, currentUser.UserId, cancellationToken);

        return Ok(new { Message = "User notification created.", AffectedUsers = affectedUsers });
    }

    [HttpPost("dummy/role")]
    public async Task<ActionResult<object>> CreateForRoles([FromBody] CreateRoleNotificationRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var affectedUsers = await _notificationService.CreateForRolesAsync(request, currentUser.UserId, cancellationToken);

        return Ok(new { Message = "Role notification created.", AffectedUsers = affectedUsers });
    }

    [HttpPost("dummy/broadcast")]
    public async Task<ActionResult<object>> CreateBroadcast([FromBody] CreateBroadcastNotificationRequest request, CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var affectedUsers = await _notificationService.CreateBroadcastAsync(request, currentUser.UserId, cancellationToken);

        return Ok(new { Message = "Broadcast notification created.", AffectedUsers = affectedUsers });
    }
}
