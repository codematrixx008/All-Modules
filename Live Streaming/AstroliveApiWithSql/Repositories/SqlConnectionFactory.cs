using System.Data;
using Microsoft.Data.SqlClient;

namespace AstroLive.Api.Repositories;

public class SqlConnectionFactory : IDbConnectionFactory
{
    private readonly IConfiguration _configuration;

    public SqlConnectionFactory(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public IDbConnection CreateConnection()
    {
        var connectionString = _configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException("ConnectionStrings:DefaultConnection is missing. Configure MSSQL before starting the API.");
        }

        return new SqlConnection(connectionString);
    }
}
