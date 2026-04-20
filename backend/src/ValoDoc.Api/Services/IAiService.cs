namespace ValoDoc.Api.Services;

public interface IAiService
{
    Task<ChatAnswer> ChatAsync(string question, IReadOnlyList<AiDocContext> docs, CancellationToken ct);
    Task<string> SummarizeAsync(string titulo, string? observaciones, CancellationToken ct);
    Task<string> GenerateDraftAsync(string tipoDocumento, string objetivo, CancellationToken ct);
    bool IsMock { get; }
}

public record AiDocContext(Guid Id, string Codigo, string Titulo, string Area, string? Observaciones);

public record ChatAnswer(string Answer, IReadOnlyList<AiDocCitation> Sources);

public record AiDocCitation(Guid Id, string Codigo, string Titulo);
