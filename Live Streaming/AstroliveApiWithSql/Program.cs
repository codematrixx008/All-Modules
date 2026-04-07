using AstroLive.Api.Configuration;
using AstroLive.Api.Hubs;
using AstroLive.Api.Repositories;
using AstroLive.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddSignalR();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.Configure<LiveKitOptions>(builder.Configuration.GetSection("LiveKit"));
builder.Services.AddSingleton<IDbConnectionFactory, SqlConnectionFactory>();
builder.Services.AddScoped<IAstrologerRepository, AstrologerRepository>();
builder.Services.AddScoped<ILiveSessionRepository, LiveSessionRepository>();
builder.Services.AddScoped<ILiveSessionEventRepository, LiveSessionEventRepository>();
builder.Services.AddSingleton<ILivePresenceService, LivePresenceService>();
builder.Services.AddSingleton<ILiveKitTokenService, LiveKitTokenService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("cors", policy =>
        policy.AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials()
            .SetIsOriginAllowed(_ => true));
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors("cors");
app.MapGet("/", () => Results.Redirect("/swagger"));
app.MapControllers();
app.MapHub<LiveHub>("/hubs/live");
app.Run();
