using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VCalApi.Data;
using VCalApi.Models;

namespace VCalApi.Controllers;

[ApiController]
[Route("api/call")]
public class CallController : ControllerBase
{
    private readonly AppDbContext _db;

    public CallController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost("create-session")]
    public async Task<IActionResult> CreateSession(CreateSessionRequest req)
    {
        try
        {
            var wallet = await _db.Wallets
                .FirstOrDefaultAsync(x => x.UserId == req.ConsumerId);

            if (wallet == null)
                return BadRequest("Wallet not found");

            if (wallet.Balance < 20)
                return BadRequest("Insufficient Balance");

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

            return Ok(session);
        }
        catch (Exception ex)
        {
            return StatusCode(500, ex.Message);
        }
    }

    [HttpPost("deduct/{sessionId}")]
    public async Task<IActionResult> Deduct(int sessionId)
    {
        var session = await _db.CallSessions.FindAsync(sessionId);
        if (session == null) return NotFound();

        var wallet = await _db.Wallets
            .FirstOrDefaultAsync(x => x.UserId == session.ConsumerId);

        if (wallet == null) return NotFound();

        wallet.Balance -= session.RatePerMinute;

        if (wallet.Balance <= 0)
        {
            session.Status = "Ended";
            session.EndedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        return Ok(wallet.Balance);
    }


    [HttpPost("accept/{id}")]
    public async Task<IActionResult> Accept(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
            return NotFound("Session not found");

        if (session.Status == "Accepted")
            return Ok("Already accepted");

        session.Status = "Accepted";
        session.AcceptedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(session);
    }

    [HttpPost("end/{id}")]
    public async Task<IActionResult> End(int id)
    {
        var session = await _db.CallSessions.FindAsync(id);

        if (session == null)
            return NotFound("Session not found");

        session.Status = "Ended";
        session.EndedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(session);
    }
}
public class CreateSessionRequest
{
    public int AstrologerId { get; set; }
    public int ConsumerId { get; set; }
    public string AstrologerName { get; set; } = "";
    public string ConsumerName { get; set; } = "";
}
