using ValoDoc.Domain.Enums;

namespace ValoDoc.Api.Contracts;

public record DocumentVersionDto(
    Guid Id,
    Guid DocumentId,
    string Version,
    string? Comentario,
    DocumentStatus Estado,
    string? UrlArchivo,
    string? CreadoPor,
    DateTimeOffset FechaCreacion,
    string? OcrEngine,
    double? OcrConfidence,
    int? TextoExtraidoCaracteres,
    DateTimeOffset? OcrProcesadoEn);
