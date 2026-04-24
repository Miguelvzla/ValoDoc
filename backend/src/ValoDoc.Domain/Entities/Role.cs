namespace ValoDoc.Domain.Entities;

public class Role
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public string? Descripcion { get; set; }
    public string? Objetivo { get; set; }
    public string? Responsabilidades { get; set; }
    public string? Tareas { get; set; }
    public string? Controles { get; set; }
    public string? Competencias { get; set; }
    public string? ReportaA { get; set; }
    public DateTimeOffset? VigenteDesde { get; set; }
    public DateTimeOffset? VigenteHasta { get; set; }
    public Guid? AreaId { get; set; }
    public Area? Area { get; set; }

    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    public ICollection<DocumentRole> DocumentRoles { get; set; } = new List<DocumentRole>();
}

public class UserRole
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public Guid RoleId { get; set; }
    public Role Role { get; set; } = null!;
    public DateTimeOffset AsignadoEn { get; set; } = DateTimeOffset.UtcNow;
}

public class DocumentRole
{
    public Guid DocumentId { get; set; }
    public Document Document { get; set; } = null!;
    public Guid RoleId { get; set; }
    public Role Role { get; set; } = null!;
    public bool Obligatorio { get; set; } = true;
}

public class TrainingProgress
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;
    public Guid DocumentId { get; set; }
    public Document Document { get; set; } = null!;
    public DateTimeOffset VisualizadoEn { get; set; } = DateTimeOffset.UtcNow;
    public required string VersionLeida { get; set; }
}
