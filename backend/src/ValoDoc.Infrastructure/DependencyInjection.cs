using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using ValoDoc.Infrastructure.Data;
using ValoDoc.Infrastructure.Ocr;
using ValoDoc.Infrastructure.Storage;

namespace ValoDoc.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddValoDocInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("SqlServer")
            ?? throw new InvalidOperationException("Missing connection string 'SqlServer' in configuration.");

        services.AddDbContext<ValoDocDbContext>(options =>
            options.UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsAssembly(typeof(ValoDocDbContext).Assembly.GetName().Name);
                sql.EnableRetryOnFailure(3);
            }));

        // Switch por config: Storage:Provider = "S3" → MinIO/AWS, else Local
        var storageProvider = configuration["Storage:Provider"] ?? "Local";
        if (string.Equals(storageProvider, "S3", StringComparison.OrdinalIgnoreCase))
        {
            services.AddSingleton<IFileStorage, S3FileStorage>();
        }
        else
        {
            services.AddSingleton<IFileStorage, LocalFileStorage>();
        }

        // OCR: PdfPig para PDFs con capa de texto, stub para el resto.
        // En prod se reemplaza por TesseractOcrService o AzureDocIntelligenceOcrService
        // para procesar PDFs escaneados + imágenes.
        services.AddSingleton<IOcrService, PdfPigOcrService>();

        return services;
    }
}
