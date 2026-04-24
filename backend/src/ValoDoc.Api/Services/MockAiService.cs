namespace ValoDoc.Api.Services;

public class MockAiService : IAiService
{
    public bool IsMock => true;

    public Task<ChatAnswer> ChatAsync(string question, IReadOnlyList<AiDocContext> docs, CancellationToken ct)
    {
        var docRefs = string.Join(", ", docs.Take(3).Select(d => d.Codigo));
        var answer =
            $"**Modo mock — respuesta de demostración.**\n\n" +
            $"Entendí tu pregunta: *\"{question.Trim()}\"*.\n\n" +
            (docs.Count > 0
                ? $"Encontré {docs.Count} documento{(docs.Count == 1 ? "" : "s")} potencialmente relevante{(docs.Count == 1 ? "" : "s")} en la biblioteca ({docRefs})." +
                  " Para obtener una respuesta real con análisis y citas, configurá `Ai:Provider=ollama` para IA local o `Anthropic:ApiKey` como conector opcional."
                : "No encontré documentación suficiente en ValoDoc para responder con respaldo documental.");

        return Task.FromResult(new ChatAnswer(
            answer,
            docs.Take(5).Select(d => new AiDocCitation(d.Id, d.Codigo, d.Titulo)).ToList()));
    }

    public Task<string> SummarizeAsync(string titulo, string? observaciones, CancellationToken ct)
    {
        var body = string.IsNullOrWhiteSpace(observaciones)
            ? "El documento no tiene resumen cargado."
            : observaciones.Length > 280 ? observaciones[..280] + "…" : observaciones;
        return Task.FromResult(
            $"**Resumen automático (mock) de \"{titulo}\":**\n\n{body}\n\n" +
            "_Para generar un resumen real, configurá `Ai:Provider=ollama` o un conector externo._");
    }

    public Task<string> GenerateDraftAsync(string tipoDocumento, string objetivo, CancellationToken ct)
    {
        return Task.FromResult(
            $"# Borrador — {tipoDocumento}\n\n" +
            "## 1. Objetivo\n" +
            $"{objetivo}\n\n" +
            "## 2. Alcance\n_Completar._\n\n" +
            "## 3. Responsabilidades\n_Completar._\n\n" +
            "## 4. Procedimiento\n_Completar._\n\n" +
            "---\n_Este borrador fue generado en modo mock. Configurá `Ai:Provider=ollama` para generación local real._");
    }
}
