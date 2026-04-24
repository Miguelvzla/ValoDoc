namespace ValoDoc.Api.Contracts;

public record RoleDto(
    Guid Id,
    string Nombre,
    string? Descripcion,
    string? Objetivo,
    string? Responsabilidades,
    string? Tareas,
    string? Controles,
    string? Competencias,
    string? ReportaA,
    DateTimeOffset? VigenteDesde,
    DateTimeOffset? VigenteHasta,
    Guid? AreaId,
    string? AreaNombre,
    int UserCount,
    int DocumentCount);

public record CreateRoleRequest(
    string Nombre,
    string? Descripcion,
    string? Objetivo,
    string? Responsabilidades,
    string? Tareas,
    string? Controles,
    string? Competencias,
    string? ReportaA,
    DateTimeOffset? VigenteDesde,
    DateTimeOffset? VigenteHasta,
    Guid? AreaId);

public record UpdateRoleRequest(
    string Nombre,
    string? Descripcion,
    string? Objetivo,
    string? Responsabilidades,
    string? Tareas,
    string? Controles,
    string? Competencias,
    string? ReportaA,
    DateTimeOffset? VigenteDesde,
    DateTimeOffset? VigenteHasta,
    Guid? AreaId);

public record UserWithRolesDto(
    Guid Id,
    string Nombre,
    string Email,
    string? Area,
    Guid? AreaId,
    IReadOnlyList<RoleRef> Roles);

public record RoleRef(Guid Id, string Nombre);

public record SetUserRolesRequest(IReadOnlyList<Guid> RoleIds);

public record SetDocumentRolesRequest(IReadOnlyList<DocRoleAssignment> Assignments);

public record DocRoleAssignment(Guid RoleId, bool Obligatorio);

public record DocumentRoleDto(Guid RoleId, string Nombre, bool Obligatorio);

public record AreaDetailDto(
    Guid Id,
    string Nombre,
    int UserCount,
    int DocumentCount,
    int RoleCount);

public record CreateAreaRequest(string Nombre);

public record ProcessNameRequest(string Nombre);

public record AdminOverviewDto(
    int TotalUsers,
    int TotalRoles,
    int TotalAreas,
    int TotalDocuments,
    int TotalDocumentsVigentes,
    int TotalAssignments,
    int UsuariosSinRol);
