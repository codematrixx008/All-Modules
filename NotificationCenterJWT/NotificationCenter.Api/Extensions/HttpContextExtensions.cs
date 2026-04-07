namespace NotificationCenter.Api.Extensions;

public static class HttpContextExtensions
{
    public static string? GetClientIp(this HttpContext httpContext)
        => httpContext.Connection.RemoteIpAddress?.ToString();

    public static string? GetUserAgent(this HttpContext httpContext)
        => httpContext.Request.Headers.UserAgent.FirstOrDefault();
}
