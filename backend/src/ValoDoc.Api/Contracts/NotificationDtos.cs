using ValoDoc.Domain.Enums;

namespace ValoDoc.Api.Contracts;

public record NotificationDto(
    Guid Id,
    NotificationType Type,
    string Mensaje,
    Guid? DocumentId,
    string? DocumentCodigo,
    string? DocumentTitulo,
    bool Leida,
    DateTimeOffset FechaCreacion);

public record InboxItemDto(
    Guid ApprovalId,
    Guid DocumentId,
    string DocumentCodigo,
    string DocumentTitulo,
    DocumentType Tipo,
    string Area,
    string Owner,
    string Version,
    int Orden,
    DateTimeOffset FechaEnvio);

public record DashboardStatsDto(
    int TotalVigentes,
    int TotalRevision,
    int TotalPendientes,
    int TotalObsoletos,
    int PorVencer30Dias,
    int Vencidos,
    double Cumplimiento,
    IReadOnlyList<ExpirationAlertDto> ProximasRevisiones);

public record ExpirationAlertDto(
    Guid DocumentId,
    string Codigo,
    string Titulo,
    string Area,
    DateTimeOffset ProximaRevision,
    int DiasRestantes);
