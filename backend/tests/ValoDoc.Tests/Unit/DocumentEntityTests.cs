using ValoDoc.Domain.Entities;
using ValoDoc.Domain.Enums;

namespace ValoDoc.Tests.Unit;

public class DocumentEntityTests
{
    [Fact]
    public void Document_default_state_is_Draft()
    {
        var doc = new Document
        {
            Codigo = "TST-001",
            Titulo = "Test",
        };

        Assert.Equal(DocumentStatus.Draft, doc.Estado);
        Assert.Equal("1.0", doc.VersionActual);
        Assert.False(doc.Confidencial);
        Assert.Empty(doc.Versiones);
        Assert.Empty(doc.Aprobaciones);
    }

    [Fact]
    public void Document_timestamps_are_set_on_creation()
    {
        var before = DateTimeOffset.UtcNow;
        var doc = new Document { Codigo = "TST-002", Titulo = "X" };
        var after = DateTimeOffset.UtcNow;

        Assert.InRange(doc.FechaCreacion, before, after);
        Assert.InRange(doc.UltimaModificacion, before, after);
    }

    [Theory]
    [InlineData(DocumentStatus.Draft)]
    [InlineData(DocumentStatus.Review)]
    [InlineData(DocumentStatus.Approved)]
    [InlineData(DocumentStatus.Obsolete)]
    [InlineData(DocumentStatus.Pending)]
    public void DocumentStatus_enum_covers_all_lifecycle_states(DocumentStatus status)
    {
        // Guardia: si alguien agrega/renombra un estado sin actualizar los tests,
        // este test sirve de recordatorio.
        Assert.True(Enum.IsDefined(typeof(DocumentStatus), status));
    }

    [Fact]
    public void DocumentApproval_starts_pending_without_fecha()
    {
        var approval = new DocumentApproval();

        Assert.Equal(ApprovalStatus.Pendiente, approval.Estado);
        Assert.Null(approval.Fecha);
        Assert.Null(approval.Comentario);
        Assert.Equal(0, approval.Orden);
    }

    [Fact]
    public void Notification_defaults_to_unread()
    {
        var n = new Notification
        {
            Mensaje = "Se asignó un documento",
            UserId = Guid.NewGuid(),
        };

        Assert.False(n.Leida);
        Assert.Null(n.FechaLectura);
        Assert.NotEqual(default, n.FechaCreacion);
    }
}
