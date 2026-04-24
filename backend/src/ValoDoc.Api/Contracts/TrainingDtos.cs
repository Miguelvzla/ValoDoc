using ValoDoc.Domain.Enums;

namespace ValoDoc.Api.Contracts;

public record TrainingItemDto(
    Guid DocumentId,
    string Codigo,
    string Titulo,
    DocumentType Tipo,
    string Area,
    string Version,
    bool Leido,
    string? VersionLeida,
    DateTimeOffset? VisualizadoEn,
    bool Desactualizado,
    IReadOnlyList<string> RolesQueLoAsignaron);

public record TrainingSummaryDto(
    int Total,
    int Leidos,
    int Pendientes,
    int Desactualizados,
    double Cumplimiento);

public record MyTrainingDto(
    TrainingSummaryDto Summary,
    IReadOnlyList<string> MyRoles,
    IReadOnlyList<TrainingItemDto> Items);

public record TrainingDashboardRowDto(
    string Area,
    int Usuarios,
    int Asignaciones,
    int Completados,
    double Cumplimiento);

public record TrainingDashboardUserDto(
    Guid UserId,
    string Nombre,
    string Email,
    string? Area,
    IReadOnlyList<string> Roles,
    int Asignados,
    int Leidos,
    double Cumplimiento);

public record TrainingDashboardDto(
    int TotalUsuarios,
    int TotalAsignaciones,
    int TotalCompletados,
    double CumplimientoGlobal,
    IReadOnlyList<TrainingDashboardRowDto> PorArea,
    IReadOnlyList<TrainingDashboardUserDto> PorUsuario);

public record OrgProcessLinkDto(
    Guid? MacroprocesoId,
    string? Macroproceso,
    Guid? ProcesoId,
    string? Proceso,
    Guid? SubprocesoId,
    string? Subproceso,
    int DocumentCount);

public record OrgUnitDto(
    Guid Id,
    string Nombre,
    string Tipo,
    int? Count,
    IReadOnlyList<OrgUnitDto> Children,
    string? Descripcion = null,
    int DocumentCount = 0,
    IReadOnlyList<OrgProcessLinkDto>? Procesos = null);
