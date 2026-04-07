using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;
using NotificationCenter.Api.Infrastructure.CurrentUser;
using NotificationCenter.Api.Services;

namespace NotificationCenter.Api.Controllers;

[ApiController]
[Route("auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly ICurrentUserAccessor _currentUserAccessor;

    public AuthController(IAuthService authService, ICurrentUserAccessor currentUserAccessor)
    {
        _authService = authService;
        _currentUserAccessor = currentUserAccessor;
    }

    [AllowAnonymous]
    [HttpGet("demo-users")]
    public async Task<ActionResult<IReadOnlyList<DemoLoginUserResponse>>> GetDemoUsers(CancellationToken cancellationToken)
    {
        var users = await _authService.GetDemoUsersAsync(cancellationToken);
        return Ok(users);
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var response = await _authService.LoginAsync(request, cancellationToken);
        if (response is null)
        {
            return Unauthorized(new { Message = "Invalid username or password." });
        }

        return Ok(response);
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<CurrentUserResponse>> Me(CancellationToken cancellationToken)
    {
        var currentUser = _currentUserAccessor.GetCurrentUser();
        var response = await _authService.GetCurrentUserAsync(currentUser.UserId, cancellationToken);
        if (response is null)
        {
            return NotFound();
        }

        return Ok(response);
    }
}
