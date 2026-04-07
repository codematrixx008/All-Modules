namespace VCalApi.Models;

public class CallSession
{
    public int Id { get; set; }
    public string RoomId { get; set; } = "";
    public int AstrologerId { get; set; }
    public int ConsumerId { get; set; }
    public string Status { get; set; } = "Requested";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? AcceptedAt { get; set; }
    public DateTime? EndedAt { get; set; }

    public string AstrologerName { get; set; } = "";
    public string ConsumerName { get; set; } = "";
    public decimal RatePerMinute { get; set; } = 20;   // example ₹20/min
}
