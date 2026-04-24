using Microsoft.EntityFrameworkCore;
using Prometheus;
using Serilog;
using ValoDoc.Infrastructure;
using ValoDoc.Infrastructure.Data;

// Logger inicial (antes de que el host levante) para capturar errores de bootstrap
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Information()
    .MinimumLevel.Override("Microsoft.AspNetCore", Serilog.Events.LogEventLevel.Warning)
    .MinimumLevel.Override("Microsoft.EntityFrameworkCore", Serilog.Events.LogEventLevel.Warning)
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    Log.Information("Arrancando ValoDoc API");

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((context, services, configuration) => configuration
    .ReadFrom.Configuration(context.Configuration)
    .ReadFrom.Services(services)
    .Enrich.FromLogContext()
    .Enrich.WithMachineName()
    .Enrich.WithEnvironmentName()
    .Enrich.WithProperty("Application", "ValoDoc.Api")
);

const string CorsPolicyName = "ValoDocFrontend";

builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
        o.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter(System.Text.Json.JsonNamingPolicy.CamelCase));
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
    o.SwaggerDoc("v1", new() { Title = "ValoDoc API", Version = "v1" });
});

builder.Services.AddValoDocInfrastructure(builder.Configuration);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ValoDoc.Api.Services.CurrentUserResolver>();
builder.Services.AddScoped<ValoDoc.Api.Services.AppAccessService>();
builder.Services.AddScoped<ValoDoc.Api.Services.AuditWriter>();

// ---- Autenticación ----
// Si Keycloak:Authority está configurado, validamos JWT contra Keycloak.
// Si no, modo mock: controllers resuelven usuario por header X-User-Email.
var keycloakAuthority = builder.Configuration["Keycloak:Authority"];
if (!string.IsNullOrWhiteSpace(keycloakAuthority))
{
    builder.Services
        .AddAuthentication(Microsoft.AspNetCore.Authentication.JwtBearer.JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.Authority = keycloakAuthority;
            options.RequireHttpsMetadata = false; // dev / localhost
            options.TokenValidationParameters.ValidateAudience = false; // Keycloak usa "account" por defecto
            options.TokenValidationParameters.NameClaimType = "preferred_username";
            options.TokenValidationParameters.RoleClaimType = "realm_access.roles";
        });
    builder.Services.AddAuthorization();
}

// AI service: camino open-source por Ollama, Anthropic opcional, mock como fallback.
var aiProvider = builder.Configuration["Ai:Provider"];
var anthropicKey = builder.Configuration["Anthropic:ApiKey"];
if (string.Equals(aiProvider, "ollama", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddHttpClient<ValoDoc.Api.Services.IAiService, ValoDoc.Api.Services.OllamaAiService>();
}
else if (string.Equals(aiProvider, "anthropic", StringComparison.OrdinalIgnoreCase) ||
         !string.IsNullOrWhiteSpace(anthropicKey))
{
    builder.Services.AddSingleton<ValoDoc.Api.Services.IAiService, ValoDoc.Api.Services.ClaudeAiService>();
}
else
{
    builder.Services.AddSingleton<ValoDoc.Api.Services.IAiService, ValoDoc.Api.Services.MockAiService>();
}

if (string.Equals(builder.Configuration["Embeddings:Provider"], "ollama", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddHttpClient<ValoDoc.Api.Services.IEmbeddingService, ValoDoc.Api.Services.OllamaEmbeddingService>();
}
else
{
    builder.Services.AddSingleton<ValoDoc.Api.Services.IEmbeddingService, ValoDoc.Api.Services.DisabledEmbeddingService>();
}
builder.Services.AddHttpClient<ValoDoc.Api.Services.IRagIndexService, ValoDoc.Api.Services.QdrantRagIndexService>();

builder.Services.AddCors(o => o.AddPolicy(CorsPolicyName, p =>
{
    p.WithOrigins(
            builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? ["http://localhost:5173"])
        .AllowAnyHeader()
        .AllowAnyMethod();
}));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseSerilogRequestLogging(options =>
{
    // Propiedades extra en cada request log (útil para filtrar en Seq)
    options.EnrichDiagnosticContext = (diag, ctx) =>
    {
        diag.Set("RequestHost", ctx.Request.Host.Value ?? "");
        diag.Set("RequestScheme", ctx.Request.Scheme);
        diag.Set("UserEmail", ctx.User?.FindFirst("email")?.Value
            ?? ctx.Request.Headers["X-User-Email"].FirstOrDefault() ?? "anonymous");
    };
});
app.UseCors(CorsPolicyName);
app.UseHttpMetrics();
if (!string.IsNullOrWhiteSpace(keycloakAuthority))
{
    app.UseAuthentication();
}
app.UseAuthorization();
app.MapMetrics();
app.MapControllers();

// ----- Seed on startup -----
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ValoDocDbContext>();
    try
    {
        await SeedData.SeedAsync(db);
    }
    catch (Exception ex)
    {
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "Error seeding database");
    }
}

app.Run();
}
catch (Exception ex)
{
    Log.Fatal(ex, "Error fatal al iniciar ValoDoc API");
    throw;
}
finally
{
    Log.CloseAndFlush();
}
