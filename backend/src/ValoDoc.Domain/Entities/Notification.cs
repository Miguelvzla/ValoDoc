using ValoDoc.Domain.Enums;

namespace ValoDoc.Domain.Entities;

public class Notification
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public Guid? DocumentId { get; set; }
    public Document? Document { get; set; }
    public NotificationType Type { get; set; }
    public required string Mensaje { get; set; }
    public bool Leida { get; set; }
    public DateTimeOffset FechaCreacion { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? FechaLectura { get; set; }
}
