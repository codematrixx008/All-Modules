using NotificationCenter.Api.Contracts.Requests;
using NotificationCenter.Api.Contracts.Responses;

namespace NotificationCenter.Api.Services;

public interface IAuthService
{
    Task<LoginResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken);
    Task<CurrentUserResponse?> GetCurrentUserAsync(int userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<DemoLoginUserResponse>> GetDemoUsersAsync(CancellationToken cancellationToken);
}
