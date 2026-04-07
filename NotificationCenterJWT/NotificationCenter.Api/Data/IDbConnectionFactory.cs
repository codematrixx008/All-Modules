using System.Data;

namespace NotificationCenter.Api.Data;

public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}
