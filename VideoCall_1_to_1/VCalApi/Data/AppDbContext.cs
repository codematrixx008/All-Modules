using Microsoft.EntityFrameworkCore;
using VCalApi.Models;

namespace VCalApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<CallSession> CallSessions => Set<CallSession>();

    public DbSet<Wallet> Wallets => Set<Wallet>();
}
