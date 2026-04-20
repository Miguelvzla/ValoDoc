using Microsoft.EntityFrameworkCore;
using ValoDoc.Domain.Entities;

namespace ValoDoc.Infrastructure.Data;

public class ValoDocDbContext : DbContext
{
    public ValoDocDbContext(DbContextOptions<ValoDocDbContext> options) : base(options) { }

    public DbSet<Document> Documents => Set<Document>();
    public DbSet<DocumentVersion> DocumentVersions => Set<DocumentVersion>();
    public DbSet<DocumentApproval> DocumentApprovals => Set<DocumentApproval>();
    public DbSet<Area> Areas => Set<Area>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Macroproceso> Macroprocesos => Set<Macroproceso>();
    public DbSet<Proceso> Procesos => Set<Proceso>();
    public DbSet<Subproceso> Subprocesos => Set<Subproceso>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Area>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            e.HasIndex(x => x.Nombre).IsUnique();
            e.HasOne(x => x.ParentArea)
                .WithMany(x => x.SubAreas)
                .HasForeignKey(x => x.ParentAreaId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<User>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            e.Property(x => x.Email).HasMaxLength(320).IsRequired();
            e.HasIndex(x => x.Email).IsUnique();
            e.HasOne(x => x.Area).WithMany().HasForeignKey(x => x.AreaId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Macroproceso>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            e.HasIndex(x => x.Nombre).IsUnique();
        });

        modelBuilder.Entity<Proceso>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            // Restrict para evitar multi-cascade-path con Document
            e.HasOne(x => x.Macroproceso)
                .WithMany(x => x.Procesos)
                .HasForeignKey(x => x.MacroprocesoId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Subproceso>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            // Restrict para evitar multi-cascade-path con Document
            e.HasOne(x => x.Proceso)
                .WithMany(x => x.Subprocesos)
                .HasForeignKey(x => x.ProcesoId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Document>(e =>
        {
            e.Property(x => x.Codigo).HasMaxLength(40).IsRequired();
            e.Property(x => x.Titulo).HasMaxLength(400).IsRequired();
            e.Property(x => x.VersionActual).HasMaxLength(20).IsRequired();
            e.Property(x => x.UrlArchivo).HasMaxLength(1000);
            e.Property(x => x.CreadoPor).HasMaxLength(200);
            e.Property(x => x.ModificadoPor).HasMaxLength(200);
            e.HasIndex(x => x.Codigo).IsUnique();
            e.HasIndex(x => x.Estado);
            e.HasIndex(x => x.Tipo);

            e.HasOne(x => x.Area).WithMany(a => a.Documents).HasForeignKey(x => x.AreaId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Macroproceso).WithMany().HasForeignKey(x => x.MacroprocesoId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.Proceso).WithMany().HasForeignKey(x => x.ProcesoId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.Subproceso).WithMany().HasForeignKey(x => x.SubprocesoId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<DocumentVersion>(e =>
        {
            e.Property(x => x.Version).HasMaxLength(20).IsRequired();
            e.Property(x => x.UrlArchivo).HasMaxLength(1000);
            e.Property(x => x.Comentario).HasMaxLength(2000);
            e.Property(x => x.CreadoPor).HasMaxLength(200);
            e.HasIndex(x => new { x.DocumentId, x.Version }).IsUnique();
            e.HasOne(x => x.Document)
                .WithMany(x => x.Versiones)
                .HasForeignKey(x => x.DocumentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DocumentApproval>(e =>
        {
            e.Property(x => x.Comentario).HasMaxLength(2000);
            e.HasOne(x => x.Document)
                .WithMany(x => x.Aprobaciones)
                .HasForeignKey(x => x.DocumentId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Area).WithMany().HasForeignKey(x => x.AreaId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Usuario).WithMany().HasForeignKey(x => x.UsuarioId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Notification>(e =>
        {
            e.Property(x => x.Mensaje).HasMaxLength(500).IsRequired();
            e.HasIndex(x => new { x.UserId, x.Leida });
            e.HasIndex(x => x.FechaCreacion);
            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Document)
                .WithMany()
                .HasForeignKey(x => x.DocumentId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
