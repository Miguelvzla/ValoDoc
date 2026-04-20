using ValoDoc.Domain.Enums;

namespace ValoDoc.Api.Contracts;

public record DocumentApprovalDto(
    Guid Id,
    Guid DocumentId,
    Guid AreaId,
    string Area,
    Guid? UsuarioId,
    string? Usuario,
    ApprovalStatus Estado,
    int Orden,
    string? Comentario,
    DateTimeOffset? Fecha);

public record RegisterApprovalRequest(
    ApprovalStatus Decision,
    string? Comentario);

public record SubmitForReviewRequest(
    IReadOnlyList<Guid> AreaIds,
    bool Secuencial);
