namespace NotificationCenter.Api.Data;

public interface IAuthRepository
{
    Task<IReadOnlyList<AuthUserRow>> GetActiveUserWithRolesByUserNameAsync(string userName, CancellationToken cancellationToken);
    Task<IReadOnlyList<AuthUserRow>> GetActiveUserWithRolesByUserIdAsync(int userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<AuthUserRow>> GetActiveUsersAsync(CancellationToken cancellationToken);
}
