using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VCalApi.Data;
using VCalApi.Hubs;
using VCalApi.Models;

namespace VCalApi.Controllers;

[ApiController]
[Route("api/call")]
public class CallController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<CallHub> _hubContext;

    public CallController(AppDbContext db, IHubContext<CallHub> hubContext)
    {
        _db = db;
        _hubContext = hubContext;
    }

    [HttpPost("create-session")]
    public async Task<IActionResult> CreateSession(CreateSessionRequest req)
    {
        try
        {
            var wallet = await _db.Wallets.FirstOrDefaultAsync(x => x.UserId == req.ConsumerId);

            if (wallet == null)
            {
                return BadRequest("Wallet not found");
            }

            if (wallet.Balance < 20)
            {
                return BadRequest("Insufficient Balance");
            }

            var roomId = Guid.NewGuid().ToString("N");

            var session = new CallSession
            {
                RoomId = roomId,
                AstrologerId = req.AstrologerId,
                ConsumerId = req.ConsumerId,
                AstrologerName = req.AstrologerName,
                ConsumerName = req.ConsumerName,
                Status = "Requested"
            };

            _db.CallSessions.Add(session);
            await _db.SaveChangesAsync();

            var astrologerConnections = CallHub.GetAstrologerConnectionIds(req.AstrologerId);
            var astrologerBusy = CallHub.IsAstrologerBusy(req.AstrologerId);

            if (astrologerConnections.Count > 0 && !astrologerBusy)
            {
                await _hubContext.Clients.Clients(astrologerConnections)
                    .SendAsync("IncomingCall", new IncomingCallEvent
                    {
                        SessionId = session.Id,
                        RoomId = session.RoomId,
                        AstrologerId = session.AstrologerId,
                        AstrologerName = session.AstrologerName,
                        ConsumerId = session.ConsumerId,
                        ConsumerName = session.ConsumerName
                    });
            }

            await NotifyAstrologerRequestUpdate(session.AstrologerId);

            return Ok(new SessionResponse(
                session,
                astrologerConnections.Count > 0,
                astrologerBusy));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ex.Message);
        }
    }

    [HttpGet("session/{id:int}")]
    public async Task<IActionResult> GetSession(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    [HttpGet("astrologer/{astrologerId:int}/requests")]
    public async Task<IActionResult> GetAstrologerRequests(int astrologerId)
    {
        var requests = await _db.CallSessions
            .Where(x => x.AstrologerId == astrologerId &&
                        (x.Status == "Requested" || x.Status == "CallbackRequested"))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return Ok(requests.Select(x => new SessionResponse(
            x,
            CallHub.IsAstrologerOnline(x.AstrologerId),
            CallHub.IsAstrologerBusy(x.AstrologerId))));
    }

    [HttpGet("astrologers/availability")]
    public IActionResult GetAstrologerAvailability([FromQuery] int[] ids)
    {
        var result = ids.Select(id => new AstrologerAvailabilityResponse
        {
            AstrologerId = id,
            IsOnline = CallHub.IsAstrologerOnline(id),
            IsBusy = CallHub.IsAstrologerBusy(id)
        });

        return Ok(result);
    }

    [HttpPost("deduct/{sessionId:int}")]
    public async Task<IActionResult> Deduct(int sessionId)
    {
        var session = await _db.CallSessions.FindAsync(sessionId);
        if (session == null) return NotFound();

        var wallet = await _db.Wallets.FirstOrDefaultAsync(x => x.UserId == session.ConsumerId);
        if (wallet == null) return NotFound();

        wallet.Balance -= session.RatePerMinute;

        if (wallet.Balance <= 0)
        {
            wallet.Balance = 0;
            session.Status = "Ended";
            session.EndedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        return Ok(wallet.Balance);
    }

    [HttpPost("accept/{id:int}")]
    public async Task<IActionResult> Accept(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        if (session.Status == "Accepted")
        {
            return Ok(new SessionResponse(
                session,
                CallHub.IsAstrologerOnline(session.AstrologerId),
                CallHub.IsAstrologerBusy(session.AstrologerId)));
        }

        session.Status = "Accepted";
        session.AcceptedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await NotifyAstrologerRequestUpdate(session.AstrologerId);

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    [HttpPost("reject/{id:int}")]
    public async Task<IActionResult> Reject(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        session.Status = "Rejected";
        session.EndedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await NotifyAstrologerRequestUpdate(session.AstrologerId);

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    [HttpPost("callback/{id:int}")]
    public async Task<IActionResult> RequestCallback(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        session.Status = "CallbackRequested";
        await _db.SaveChangesAsync();

        var consumerConnections = CallHub.GetConsumerConnectionIds(session.ConsumerId);
        if (consumerConnections.Count > 0)
        {
            await _hubContext.Clients.Clients(consumerConnections)
                .SendAsync("CallbackOffer", new CallbackOfferEvent
                {
                    SessionId = session.Id,
                    RoomId = session.RoomId,
                    AstrologerId = session.AstrologerId,
                    AstrologerName = session.AstrologerName,
                    ConsumerId = session.ConsumerId,
                    ConsumerName = session.ConsumerName
                });
        }

        await NotifyAstrologerRequestUpdate(session.AstrologerId);

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    [HttpPost("callback-accept/{id:int}")]
    public async Task<IActionResult> AcceptCallback(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        session.Status = "Accepted";
        session.AcceptedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var astrologerConnections = CallHub.GetAstrologerConnectionIds(session.AstrologerId);
        if (astrologerConnections.Count > 0)
        {
            await _hubContext.Clients.Clients(astrologerConnections)
                .SendAsync("CallbackAccepted", new CallbackOfferEvent
                {
                    SessionId = session.Id,
                    RoomId = session.RoomId,
                    AstrologerId = session.AstrologerId,
                    AstrologerName = session.AstrologerName,
                    ConsumerId = session.ConsumerId,
                    ConsumerName = session.ConsumerName
                });
        }

        await NotifyAstrologerRequestUpdate(session.AstrologerId);

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    [HttpPost("callback-decline/{id:int}")]
    public async Task<IActionResult> DeclineCallback(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        session.Status = "Requested";
        await _db.SaveChangesAsync();

        var astrologerConnections = CallHub.GetAstrologerConnectionIds(session.AstrologerId);
        if (astrologerConnections.Count > 0)
        {
            await _hubContext.Clients.Clients(astrologerConnections)
                .SendAsync("CallbackDeclined", new CallbackOfferEvent
                {
                    SessionId = session.Id,
                    RoomId = session.RoomId,
                    AstrologerId = session.AstrologerId,
                    AstrologerName = session.AstrologerName,
                    ConsumerId = session.ConsumerId,
                    ConsumerName = session.ConsumerName
                });
        }

        await NotifyAstrologerRequestUpdate(session.AstrologerId);

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    [HttpPost("end/{id:int}")]
    public async Task<IActionResult> End(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
        {
            return NotFound("Session not found");
        }

        session.Status = "Ended";
        session.EndedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        await NotifyAstrologerRequestUpdate(session.AstrologerId);

        return Ok(new SessionResponse(
            session,
            CallHub.IsAstrologerOnline(session.AstrologerId),
            CallHub.IsAstrologerBusy(session.AstrologerId)));
    }

    private async Task NotifyAstrologerRequestUpdate(int astrologerId)
    {
        var astrologerConnections = CallHub.GetAstrologerConnectionIds(astrologerId);
        if (astrologerConnections.Count == 0)
        {
            return;
        }

        await _hubContext.Clients.Clients(astrologerConnections)
            .SendAsync("PendingRequestsUpdated", astrologerId);
    }
}

public class CreateSessionRequest
{
    public int AstrologerId { get; set; }
    public int ConsumerId { get; set; }
    public string AstrologerName { get; set; } = "";
    public string ConsumerName { get; set; } = "";
}

public class IncomingCallEvent
{
    public int SessionId { get; set; }
    public string RoomId { get; set; } = "";
    public int AstrologerId { get; set; }
    public string AstrologerName { get; set; } = "";
    public int ConsumerId { get; set; }
    public string ConsumerName { get; set; } = "";
}

public class CallbackOfferEvent
{
    public int SessionId { get; set; }
    public string RoomId { get; set; } = "";
    public int AstrologerId { get; set; }
    public string AstrologerName { get; set; } = "";
    public int ConsumerId { get; set; }
    public string ConsumerName { get; set; } = "";
}

public class AstrologerAvailabilityResponse
{
    public int AstrologerId { get; set; }
    public bool IsOnline { get; set; }
    public bool IsBusy { get; set; }
}

public record SessionResponse(
    int Id,
    string RoomId,
    int AstrologerId,
    int ConsumerId,
    string AstrologerName,
    string ConsumerName,
    string Status,
    decimal RatePerMinute,
    DateTime CreatedAt,
    DateTime? AcceptedAt,
    DateTime? EndedAt,
    bool AstrologerOnline,
    bool AstrologerBusy)
{
    public SessionResponse(CallSession session, bool astrologerOnline, bool astrologerBusy)
        : this(
            session.Id,
            session.RoomId,
            session.AstrologerId,
            session.ConsumerId,
            session.AstrologerName,
            session.ConsumerName,
            session.Status,
            session.RatePerMinute,
            session.CreatedAt,
            session.AcceptedAt,
            session.EndedAt,
            astrologerOnline,
            astrologerBusy)
    {
    }
}
