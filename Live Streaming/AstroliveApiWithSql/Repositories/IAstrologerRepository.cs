using AstroLive.Api.Models;

namespace AstroLive.Api.Repositories;

public interface IAstrologerRepository
{
    Task<IReadOnlyList<AstrologerProfile>> GetAllAsync();
    Task<AstrologerProfile?> GetByIdAsync(int id);
}
