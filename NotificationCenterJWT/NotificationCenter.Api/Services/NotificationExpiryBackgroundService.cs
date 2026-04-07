namespace NotificationCenter.Api.Services;

public sealed class NotificationExpiryBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _serviceScopeFactory;
    private readonly ILogger<NotificationExpiryBackgroundService> _logger;
    private readonly IConfiguration _configuration;

    public NotificationExpiryBackgroundService(
        IServiceScopeFactory serviceScopeFactory,
        ILogger<NotificationExpiryBackgroundService> logger,
        IConfiguration configuration)
    {
        _serviceScopeFactory = serviceScopeFactory;
        _logger = logger;
        _configuration = configuration;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var intervalSeconds = _configuration.GetValue<int?>("NotificationSettings:ExpirySweepIntervalSeconds") ?? 60;
        var timer = new PeriodicTimer(TimeSpan.FromSeconds(intervalSeconds));

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _serviceScopeFactory.CreateScope();
                var service = scope.ServiceProvider.GetRequiredService<INotificationService>();
                await service.SweepExpiredAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error while sweeping expired notification recipients.");
            }

            await timer.WaitForNextTickAsync(stoppingToken);
        }
    }
}
