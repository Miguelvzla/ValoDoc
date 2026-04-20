using ValoDoc.Domain.Enums;

namespace ValoDoc.Api.Contracts;

public record DocumentListItemDto(
    Guid Id,
    string Codigo,
    string Titulo,
    DocumentType Tipo,
    DocumentStatus Estado,
    string Area,
    string Owner,
    string Macroproceso,
    string? Proceso,
    string Version,
    bool Confidencial,
    DateTimeOffset? FechaVigencia,
    DateTimeOffset UltimaModificacion);

public record DocumentDetailDto(
    Guid Id,
    string Codigo,
    string Titulo,
    DocumentType Tipo,
    DocumentStatus Estado,
    string Area,
    string Owner,
    string? Macroproceso,
    string? Proceso,
    string? Subproceso,
    string Version,
    bool Confidencial,
    DateTimeOffset? FechaAprobacion,
    DateTimeOffset? FechaVigencia,
    DateTimeOffset? ProximaRevision,
    string? Observaciones,
    DateTimeOffset FechaCreacion,
    DateTimeOffset UltimaModificacion);

public record CreateDocumentRequest(
    string Codigo,
    string Titulo,
    DocumentType Tipo,
    Guid AreaId,
    Guid OwnerId,
    Guid? MacroprocesoId,
    Guid? ProcesoId,
    Guid? SubprocesoId,
    bool Confidencial,
    DateTimeOffset? FechaVigencia,
    DateTimeOffset? ProximaRevision,
    string? Observaciones);

public record DocumentFilters(
    string? Query,
    DocumentStatus? Estado,
    DocumentType? Tipo,
    Guid? AreaId,
    int Page = 1,
    int PageSize = 20);
