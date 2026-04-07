namespace NotificationCenter.Api.Infrastructure.CurrentUser;

public interface ICurrentUserAccessor
{
    CurrentUserInfo GetCurrentUser();
}
