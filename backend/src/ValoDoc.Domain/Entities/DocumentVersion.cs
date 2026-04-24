using ValoDoc.Domain.Enums;

namespace ValoDoc.Domain.Entities;

public class DocumentVersion
{
    public Guid Id { get; set; }
    public Guid DocumentId { get; set; }
    public Document Document { get; set; } = null!;
    public required string Version { get; set; }
    public string? UrlArchivo { get; set; }
    public string? Comentario { get; set; }
    public DocumentStatus Estado { get; set; } = DocumentStatus.Draft;
    public DateTimeOffset FechaCreacion { get; set; } = DateTimeOffset.UtcNow;
    public string? CreadoPor { get; set; }
    public string? TextoExtraido { get; set; }
    public string? OcrEngine { get; set; }
    public double? OcrConfidence { get; set; }
    public DateTimeOffset? OcrProcesadoEn { get; set; }
}
