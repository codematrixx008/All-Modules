using System.IdentityModel.Tokens.Jwt;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using AstroLive.Api.Configuration;

namespace AstroLive.Api.Services;

public class LiveKitTokenService : ILiveKitTokenService
{
    private readonly LiveKitOptions _options;

    public LiveKitTokenService(IOptions<LiveKitOptions> options)
    {
        _options = options.Value;
    }

    public string CreateHostToken(string identity, string roomName, string displayName)
    {
        return CreateToken(identity, roomName, displayName, canPublish: true);
    }

    public string CreateViewerToken(string identity, string roomName, string displayName)
    {
        return CreateToken(identity, roomName, displayName, canPublish: false);
    }

    private string CreateToken(string identity, string roomName, string displayName, bool canPublish)
    {
        if (string.IsNullOrWhiteSpace(_options.ApiKey) || string.IsNullOrWhiteSpace(_options.ApiSecret))
        {
            throw new InvalidOperationException("LiveKit ApiKey/ApiSecret are missing. Configure them before starting a live session.");
        }

        var now = DateTimeOffset.UtcNow;
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.ApiSecret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var payload = new JwtPayload
        {
            { JwtRegisteredClaimNames.Sub, identity },
            { JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N") },
            { JwtRegisteredClaimNames.Iss, _options.ApiKey },
            { JwtRegisteredClaimNames.Nbf, now.ToUnixTimeSeconds() },
            { JwtRegisteredClaimNames.Exp, now.AddHours(6).ToUnixTimeSeconds() },
            { "name", displayName },
            {
                "video",
                new Dictionary<string, object>
                {
                    { "room", roomName },
                    { "roomJoin", true },
                    { "canPublish", canPublish },
                    { "canSubscribe", true },
                    { "canPublishData", true }
                }
            }
        };

        var token = new JwtSecurityToken(new JwtHeader(credentials), payload);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
