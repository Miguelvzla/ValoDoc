namespace ValoDoc.Api.Contracts;

public record AuditEventDto(
    Guid Id,
    Guid? DocumentId,
    string? Codigo,
    string? Titulo,
    string Actor,
    string Category,
    string Action,
    string? Detail,
    string? EntityType,
    string Source,
    DateTimeOffset Fecha);
