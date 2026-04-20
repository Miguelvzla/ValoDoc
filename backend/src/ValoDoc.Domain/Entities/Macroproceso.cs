namespace ValoDoc.Domain.Entities;

public class Macroproceso
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public string? Descripcion { get; set; }
    public ICollection<Proceso> Procesos { get; set; } = new List<Proceso>();
}

public class Proceso
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public Guid MacroprocesoId { get; set; }
    public Macroproceso Macroproceso { get; set; } = null!;
    public ICollection<Subproceso> Subprocesos { get; set; } = new List<Subproceso>();
}

public class Subproceso
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public Guid ProcesoId { get; set; }
    public Proceso Proceso { get; set; } = null!;
}
