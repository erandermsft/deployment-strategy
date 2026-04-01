using System.Reflection;
using Azure.Monitor.OpenTelemetry.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenTelemetry().UseAzureMonitor();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

var app = builder.Build();
app.UseCors();

// --- Error simulation state ---
var simulateErrors = false;
var startTime = DateTime.UtcNow;

// Middleware: simulate errors for demo purposes (App Insights captures the telemetry)
app.Use(async (context, next) =>
{
    var path = context.Request.Path;
    var isExempt = path.StartsWithSegments("/api/health")
                || path.StartsWithSegments("/api/version")
                || path.StartsWithSegments("/api/simulate-error");

    if (simulateErrors && path.StartsWithSegments("/api") && !isExempt)
    {
        if (Random.Shared.Next(100) < 30)
        {
            context.Response.StatusCode = 500;
            await context.Response.WriteAsJsonAsync(new { error = "Simulated failure" });
            return;
        }
    }

    await next();
});

// --- API Endpoints ---

// Health endpoint – basic liveness check (real metrics come from Azure Monitor)
app.MapGet("/api/health", () =>
{
    var uptime = DateTime.UtcNow - startTime;

    return Results.Ok(new
    {
        status = "healthy",
        uptimeSeconds = (int)uptime.TotalSeconds,
        simulatingErrors = simulateErrors
    });
});

// Version + slot info – visible in the frontend to show which version is running
app.MapGet("/api/version", () =>
{
    var version = Assembly.GetExecutingAssembly()
        .GetCustomAttribute<AssemblyInformationalVersionAttribute>()?
        .InformationalVersion ?? "unknown";

    return Results.Ok(new
    {
        version,
        slot = Environment.GetEnvironmentVariable("WEBSITE_SLOT_NAME") ?? "production",
        machineName = Environment.MachineName,
        environment = app.Environment.EnvironmentName,
        timestamp = DateTime.UtcNow
    });
});

// Toggle error simulation – call POST to enable, DELETE to disable
app.MapPost("/api/simulate-error", () =>
{
    simulateErrors = true;
    return Results.Ok(new { simulatingErrors = true, message = "Error simulation ENABLED – ~30% of API requests will fail" });
});

app.MapDelete("/api/simulate-error", () =>
{
    simulateErrors = false;
    return Results.Ok(new { simulatingErrors = false, message = "Error simulation DISABLED" });
});

// Weather forecast – a sample API endpoint
var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/api/weatherforecast", () =>
{
    return Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast(
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        )).ToArray();
});

// --- Static Files + SPA Fallback ---
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("index.html");

app.Run();

record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
