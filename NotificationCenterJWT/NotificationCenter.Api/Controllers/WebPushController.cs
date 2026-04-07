using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Extensions;
using NotificationCenter.Api.Infrastructure.CurrentUser;
using NotificationCenter.Api.Services;

namespace NotificationCenter.Api.Controllers;

[ApiController]
[Authorize]
[Route("webpush")]
public sealed class WebPushController : ControllerBase
{
    private readonly ICurrentUserAccessor _currentUserAccessor;
    private readonly IWebPushService _webPushService;

    public WebPushController(ICurrentUserAccessor currentUserAccessor, IWebPushService webPushService)
    {
        _currentUserAccessor = currentUserAccessor;
        _webPushService = webPushService;
    }

    [HttpGet("config")]
    public ActionResult<WebPushConfigurationResponse> GetConfiguration()
        => Ok(_webPushService.GetConfiguration());

    [HttpPost("subscribe")]
    public async Task<ActionResult<PushSubscriptionStatusResponse>> Subscribe(
        [FromBody] RegisterPushSubscriptionRequest request,
        CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _webPushService.RegisterAsync(currentUser.UserId, request, HttpContext.GetClientIp(), cancellationToken);

        return Ok(new PushSubscriptionStatusResponse
        {
            Success = true,
            Message = "Browser push subscription saved."
        });
    }

    [HttpPost("unsubscribe")]
    public async Task<ActionResult<PushSubscriptionStatusResponse>> Unsubscribe(
        [FromBody] UnregisterPushSubscriptionRequest request,
        CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        await _webPushService.UnregisterAsync(currentUser.UserId, request.Endpoint, cancellationToken);

        return Ok(new PushSubscriptionStatusResponse
        {
            Success = true,
            Message = "Browser push subscription removed."
        });
    }
}
