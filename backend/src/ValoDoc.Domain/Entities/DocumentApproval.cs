using ValoDoc.Domain.Enums;

namespace ValoDoc.Domain.Entities;

public class DocumentApproval
{
    public Guid Id { get; set; }
    public Guid DocumentId { get; set; }
    public Document Document { get; set; } = null!;
    public Guid AreaId { get; set; }
    public Area Area { get; set; } = null!;
    public Guid? UsuarioId { get; set; }
    public User? Usuario { get; set; }
    public ApprovalStatus Estado { get; set; } = ApprovalStatus.Pendiente;
    public int Orden { get; set; }
    public string? Comentario { get; set; }
    public DateTimeOffset? Fecha { get; set; }
}
