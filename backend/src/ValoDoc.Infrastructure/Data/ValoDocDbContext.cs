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
    public DbSet<Producto> Productos => Set<Producto>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<DocumentRole> DocumentRoles => Set<DocumentRole>();
    public DbSet<TrainingProgress> TrainingProgress => Set<TrainingProgress>();
    public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();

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

        modelBuilder.Entity<Producto>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            e.Property(x => x.Descripcion).HasMaxLength(500);
            e.HasIndex(x => x.Nombre).IsUnique();
        });

        modelBuilder.Entity<Document>(e =>
        {
            e.Property(x => x.Codigo).HasMaxLength(40).IsRequired();
            e.Property(x => x.Titulo).HasMaxLength(400).IsRequired();
            e.Property(x => x.VersionActual).HasMaxLength(20).IsRequired();
            e.Property(x => x.UrlArchivo).HasMaxLength(1000);
            e.Property(x => x.UrlFuente).HasMaxLength(1000);
            e.Property(x => x.Criticidad).HasMaxLength(40);
            e.Property(x => x.Tags).HasMaxLength(500);
            e.Property(x => x.SistemaAplicacion).HasMaxLength(200);
            e.Property(x => x.CreadoPor).HasMaxLength(200);
            e.Property(x => x.ModificadoPor).HasMaxLength(200);
            e.HasIndex(x => x.Codigo).IsUnique();
            e.HasIndex(x => x.Estado);
            e.HasIndex(x => x.Tipo);
            e.HasIndex(x => x.ProductoId);

            e.HasOne(x => x.Area).WithMany(a => a.Documents).HasForeignKey(x => x.AreaId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Macroproceso).WithMany().HasForeignKey(x => x.MacroprocesoId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.Proceso).WithMany().HasForeignKey(x => x.ProcesoId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.Subproceso).WithMany().HasForeignKey(x => x.SubprocesoId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.Producto).WithMany(p => p.Documents).HasForeignKey(x => x.ProductoId).OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<DocumentVersion>(e =>
        {
            e.Property(x => x.Version).HasMaxLength(20).IsRequired();
            e.Property(x => x.UrlArchivo).HasMaxLength(1000);
            e.Property(x => x.Comentario).HasMaxLength(2000);
            e.Property(x => x.CreadoPor).HasMaxLength(200);
            e.Property(x => x.OcrEngine).HasMaxLength(80);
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

        modelBuilder.Entity<Role>(e =>
        {
            e.Property(x => x.Nombre).HasMaxLength(200).IsRequired();
            e.Property(x => x.Descripcion).HasMaxLength(1000);
            e.Property(x => x.Objetivo).HasMaxLength(1000);
            e.Property(x => x.Responsabilidades).HasMaxLength(4000);
            e.Property(x => x.Tareas).HasMaxLength(4000);
            e.Property(x => x.Controles).HasMaxLength(4000);
            e.Property(x => x.Competencias).HasMaxLength(4000);
            e.Property(x => x.ReportaA).HasMaxLength(200);
            e.HasIndex(x => x.Nombre).IsUnique();
            e.HasOne(x => x.Area)
                .WithMany()
                .HasForeignKey(x => x.AreaId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<UserRole>(e =>
        {
            e.HasKey(x => new { x.UserId, x.RoleId });
            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Role)
                .WithMany(r => r.UserRoles)
                .HasForeignKey(x => x.RoleId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DocumentRole>(e =>
        {
            e.HasKey(x => new { x.DocumentId, x.RoleId });
            e.HasOne(x => x.Document)
                .WithMany()
                .HasForeignKey(x => x.DocumentId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Role)
                .WithMany(r => r.DocumentRoles)
                .HasForeignKey(x => x.RoleId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TrainingProgress>(e =>
        {
            e.Property(x => x.VersionLeida).HasMaxLength(20).IsRequired();
            e.HasIndex(x => new { x.UserId, x.DocumentId }).IsUnique();
            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Document)
                .WithMany()
                .HasForeignKey(x => x.DocumentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<AuditEvent>(e =>
        {
            e.Property(x => x.Actor).HasMaxLength(200).IsRequired();
            e.Property(x => x.Category).HasMaxLength(60).IsRequired();
            e.Property(x => x.Action).HasMaxLength(160).IsRequired();
            e.Property(x => x.Detail).HasMaxLength(2000);
            e.Property(x => x.EntityType).HasMaxLength(80);
            e.Property(x => x.EntityId).HasMaxLength(120);
            e.HasIndex(x => x.Fecha);
            e.HasIndex(x => x.Category);
            e.HasIndex(x => x.DocumentId);
            e.HasOne(x => x.Document)
                .WithMany()
                .HasForeignKey(x => x.DocumentId)
                .OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
