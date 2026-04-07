namespace AstroLive.Api.Repositories;

public interface ILiveSessionEventRepository
{
    Task AddAsync(int liveSessionId, string eventType, string actorRole, string actorName, string source, object? payload = null, int? actorUserId = null);
}
