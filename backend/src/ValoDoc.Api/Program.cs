using Microsoft.EntityFrameworkCore;
using ValoDoc.Infrastructure;
using ValoDoc.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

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

// AI service — Claude si hay API key, mock si no
var anthropicKey = builder.Configuration["Anthropic:ApiKey"];
if (!string.IsNullOrWhiteSpace(anthropicKey))
{
    builder.Services.AddSingleton<ValoDoc.Api.Services.IAiService, ValoDoc.Api.Services.ClaudeAiService>();
}
else
{
    builder.Services.AddSingleton<ValoDoc.Api.Services.IAiService, ValoDoc.Api.Services.MockAiService>();
}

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

app.UseCors(CorsPolicyName);
app.UseAuthorization();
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
