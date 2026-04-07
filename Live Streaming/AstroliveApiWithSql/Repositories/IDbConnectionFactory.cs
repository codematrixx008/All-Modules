using System.Data;

namespace AstroLive.Api.Repositories;

public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}
