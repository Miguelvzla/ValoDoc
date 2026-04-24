using ValoDoc.Domain.Enums;

namespace ValoDoc.Domain.Entities;

public class Document
{
    public Guid Id { get; set; }
    public required string Codigo { get; set; }
    public required string Titulo { get; set; }
    public DocumentType Tipo { get; set; }
    public DocumentStatus Estado { get; set; } = DocumentStatus.Draft;

    public Guid AreaId { get; set; }
    public Area Area { get; set; } = null!;

    public Guid OwnerId { get; set; }
    public User Owner { get; set; } = null!;

    public Guid? MacroprocesoId { get; set; }
    public Macroproceso? Macroproceso { get; set; }
    public Guid? ProcesoId { get; set; }
    public Proceso? Proceso { get; set; }
    public Guid? SubprocesoId { get; set; }
    public Subproceso? Subproceso { get; set; }

    public Guid? ProductoId { get; set; }
    public Producto? Producto { get; set; }

    public string VersionActual { get; set; } = "1.0";
    public bool Confidencial { get; set; }
    public string? Criticidad { get; set; }
    public string? Tags { get; set; }

    public DateTimeOffset? FechaAprobacion { get; set; }
    public DateTimeOffset? FechaVigencia { get; set; }
    public DateTimeOffset? ProximaRevision { get; set; }
    public DateTimeOffset? FechaVencimiento { get; set; }

    public string? UrlArchivo { get; set; }
    public string? UrlFuente { get; set; }
    public string? SistemaAplicacion { get; set; }
    public string? Observaciones { get; set; }

    public DateTimeOffset FechaCreacion { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UltimaModificacion { get; set; } = DateTimeOffset.UtcNow;
    public string? CreadoPor { get; set; }
    public string? ModificadoPor { get; set; }

    public ICollection<DocumentVersion> Versiones { get; set; } = new List<DocumentVersion>();
    public ICollection<DocumentApproval> Aprobaciones { get; set; } = new List<DocumentApproval>();
}
