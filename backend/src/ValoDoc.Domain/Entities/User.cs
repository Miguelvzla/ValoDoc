namespace ValoDoc.Domain.Entities;

public class User
{
    public Guid Id { get; set; }
    public required string Nombre { get; set; }
    public required string Email { get; set; }
    public Guid? AreaId { get; set; }
    public Area? Area { get; set; }
}
