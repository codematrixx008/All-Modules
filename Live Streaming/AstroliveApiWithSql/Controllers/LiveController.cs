using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using AstroLive.Api.Configuration;
using AstroLive.Api.Models;
using AstroLive.Api.Repositories;
using AstroLive.Api.Services;

namespace AstroLive.Api.Controllers;

[ApiController]
[Route("api/live")]
public class LiveController : ControllerBase
{
    private readonly IAstrologerRepository _astrologers;
    private readonly ILiveSessionRepository _sessions;
    private readonly ILiveSessionEventRepository _events;
    private readonly ILivePresenceService _presence;
    private readonly ILiveKitTokenService _liveKitTokenService;
    private readonly LiveKitOptions _liveKitOptions;

    public LiveController(
        IAstrologerRepository astrologers,
        ILiveSessionRepository sessions,
        ILiveSessionEventRepository events,
        ILivePresenceService presence,
        ILiveKitTokenService liveKitTokenService,
        IOptions<LiveKitOptions> liveKitOptions)
    {
        _astrologers = astrologers;
        _sessions = sessions;
        _events = events;
        _presence = presence;
        _liveKitTokenService = liveKitTokenService;
        _liveKitOptions = liveKitOptions.Value;
    }

    [HttpGet("astrologers")]
    public async Task<IActionResult> GetAstrologers()
    {
        return Ok(await _astrologers.GetAllAsync());
    }

    [HttpGet("active")]
    public async Task<IActionResult> GetActiveLives()
    {
        var active = await _sessions.GetActiveAsync(_presence.GetViewerCountsForActiveSessions(Array.Empty<int>()));
        var counts = _presence.GetViewerCountsForActiveSessions(active.Select(x => x.Id));
        var refreshed = active.Select(x =>
        {
            x.ViewerCount = counts.TryGetValue(x.Id, out var count) ? count : 0;
            return x;
        }).ToList();
        return Ok(refreshed);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetLive(int id)
    {
        var session = await _sessions.GetByIdAsync(id, _presence.GetViewerCount(id));
        if (session == null)
        {
            return NotFound();
        }

        return Ok(session);
    }

    [HttpPost("start")]
    public async Task<IActionResult> Start(StartLiveRequest request)
    {
        if (request.AstrologerId <= 0)
        {
            return BadRequest("AstrologerId is required");
        }

        var astrologer = await _astrologers.GetByIdAsync(request.AstrologerId);
        if (astrologer == null || !astrologer.IsActive)
        {
            return BadRequest("Astrologer not found or inactive");
        }

        if (await _sessions.HasOpenSessionForAstrologerAsync(request.AstrologerId))
        {
            return Conflict("Astrologer already has an active live session");
        }

        var session = await _sessions.CreateAsync(astrologer, request);
        await _events.AddAsync(session.Id, "StartRequested", "host", astrologer.DisplayName, "api", new { session.Title, session.Description, session.MediaRoomName });

        var hostIdentity = $"astrologer-{session.AstrologerId}";
        return Ok(ToJoinResponse(session, 0, _liveKitTokenService.CreateHostToken(hostIdentity, session.MediaRoomName, astrologer.DisplayName)));
    }

    [HttpPost("{id:int}/join")]
    public async Task<IActionResult> Join(int id, JoinLiveRequest request)
    {
        var session = await _sessions.GetSessionRecordAsync(id);
        if (session == null)
        {
            return NotFound();
        }

        if (session.Status != "Live")
        {
            return Conflict("Live session is not active");
        }

        var generatedGuestName = $"Guest-{Guid.NewGuid():N}";
        var safeName = string.IsNullOrWhiteSpace(request.DisplayName)
            ? generatedGuestName.Substring(0, 11)
            : request.DisplayName.Trim();
        var identity = $"viewer-{Guid.NewGuid():N}";
        var viewerCount = _presence.GetViewerCount(id);

        return Ok(ToJoinResponse(session, viewerCount, _liveKitTokenService.CreateViewerToken(identity, session.MediaRoomName, safeName)));
    }

    [HttpPost("{id:int}/stop")]
    public async Task<IActionResult> Stop(int id)
    {
        var session = await _sessions.GetSessionRecordAsync(id);
        if (session == null)
        {
            return NotFound();
        }

        if (session.Status == "Ended")
        {
            var ended = await _sessions.GetByIdAsync(id, _presence.GetViewerCount(id));
            return Ok(ended);
        }

        var peakViewers = _presence.GetViewerCount(id);
        await _sessions.MarkEndedAsync(id, "StoppedFromApi", peakViewers);
        await _events.AddAsync(id, "Ended", "system", session.AstrologerDisplayNameSnapshot, "api", new { Reason = "StoppedFromApi", PeakViewerCount = peakViewers });

        var endedResponse = await _sessions.GetByIdAsync(id, _presence.GetViewerCount(id));
        return Ok(endedResponse);
    }

    [HttpGet("{id:int}/messages")]
    public IActionResult GetMessages(int id)
    {
        return Ok(Array.Empty<ChatMessageDto>());
    }

    private LiveMediaJoinResponse ToJoinResponse(LiveSession session, int viewerCount, string token)
    {
        return new LiveMediaJoinResponse
        {
            LiveSessionId = session.Id,
            Id = session.Id,
            PublicId = session.PublicId,
            AstrologerId = session.AstrologerId,
            AstrologerName = session.AstrologerDisplayNameSnapshot,
            Title = session.Title,
            Description = session.Description,
            Status = session.Status,
            StartedAtUtc = session.ActualStartedAtUtc,
            CreatedAtUtc = session.CreatedAtUtc,
            EndedAtUtc = session.EndedAtUtc,
            EndedReason = session.EndedReason,
            ViewerCount = viewerCount,
            MediaRoomName = session.MediaRoomName,
            ChatEnabled = session.ChatEnabled,
            Astrologer = new AstrologerSummaryDto
            {
                Id = session.AstrologerId,
                DisplayName = session.AstrologerDisplayNameSnapshot,
                Expertise = session.AstrologerExpertiseSnapshot,
                AvatarUrl = session.AstrologerAvatarUrlSnapshot,
                BioShort = session.AstrologerBioShortSnapshot
            },
            LiveKitUrl = _liveKitOptions.Url,
            Token = token
        };
    }
}
