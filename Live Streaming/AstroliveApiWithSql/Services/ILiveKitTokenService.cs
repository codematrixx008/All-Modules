namespace AstroLive.Api.Services;

public interface ILiveKitTokenService
{
    string CreateHostToken(string identity, string roomName, string displayName);
    string CreateViewerToken(string identity, string roomName, string displayName);
}
