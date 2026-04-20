namespace ValoDoc.Domain.Entities;

public class Area
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public Guid? ParentAreaId { get; set; }
    public Area? ParentArea { get; set; }
    public ICollection<Area> SubAreas { get; set; } = new List<Area>();
    public ICollection<Document> Documents { get; set; } = new List<Document>();
}
