namespace ValoDoc.Domain.Entities;

public class Producto
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public string? Descripcion { get; set; }
    public bool Activo { get; set; } = true;

    public ICollection<Document> Documents { get; set; } = new List<Document>();
}
