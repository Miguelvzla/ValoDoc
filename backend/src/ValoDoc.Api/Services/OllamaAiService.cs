using System.Text;
using System.Text.Json;

namespace ValoDoc.Api.Services;

public class OllamaAiService : IAiService
{
    public bool IsMock => false;

    private readonly HttpClient _http;
    private readonly string _model;

    public OllamaAiService(HttpClient http, IConfiguration configuration)
    {
        _http = http;
        _http.BaseAddress = new Uri(configuration["Ollama:BaseUrl"] ?? "http://localhost:11434");
        _model = configuration["Ollama:ChatModel"] ?? "llama3.1:8b";
    }

    public async Task<ChatAnswer> ChatAsync(string question, IReadOnlyList<AiDocContext> docs, CancellationToken ct)
    {
        var answer = await CompleteAsync(BuildChatSystemPrompt(docs), question, ct);
        return new ChatAnswer(answer, docs.Select(d => new AiDocCitation(d.Id, d.Codigo, d.Titulo)).ToList());
    }

    public Task<string> SummarizeAsync(string titulo, string? observaciones, CancellationToken ct)
    {
        const string system =
            "Sos un asistente documental bancario. Resumí en español formal, máximo 4 líneas. No inventes datos.";
        var user = $"Título: {titulo}\n\nContenido disponible:\n{observaciones ?? "(sin observaciones)"}";
        return CompleteAsync(system, user, ct);
    }

    public Task<string> GenerateDraftAsync(string tipoDocumento, string objetivo, CancellationToken ct)
    {
        const string system =
            "Sos un asistente normativo del banco. Generá un borrador en Markdown con secciones: " +
            "1) Objetivo, 2) Alcance, 3) Responsabilidades, 4) Desarrollo, 5) Controles. " +
            "Marcá con [COMPLETAR] los datos faltantes. No inventes normativa específica.";
        var user = $"Tipo: {tipoDocumento}\n\nObjetivo:\n{objetivo}";
        return CompleteAsync(system, user, ct);
    }

    private async Task<string> CompleteAsync(string system, string user, CancellationToken ct)
    {
        var body = new
        {
            model = _model,
            stream = false,
            messages = new[]
            {
                new { role = "system", content = system },
                new { role = "user", content = user },
            },
        };

        using var content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        using var response = await _http.PostAsync("/api/chat", content, ct);
        response.EnsureSuccessStatusCode();

        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var json = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
        return json.RootElement
            .GetProperty("message")
            .GetProperty("content")
            .GetString()
            ?.Trim() ?? string.Empty;
    }

    private static string BuildChatSystemPrompt(IReadOnlyList<AiDocContext> docs)
    {
        var sb = new StringBuilder();
        sb.AppendLine("Sos el asistente documental de ValoDoc para un banco.");
        sb.AppendLine("Respondé en español formal y usá únicamente el contexto documental provisto.");
        sb.AppendLine("No uses conocimiento general, memoria del modelo, internet ni supuestos para completar huecos.");
        sb.AppendLine("Si el contexto no contiene evidencia suficiente para responder, decilo explícitamente.");
        sb.AppendLine("Citá códigos documentales cuando respondas y no cites documentos que no aparezcan en el contexto.");
        sb.AppendLine();

        if (docs.Count == 0)
        {
            sb.AppendLine("Contexto: no se encontraron documentos relevantes.");
            return sb.ToString();
        }

        sb.AppendLine("Contexto documental:");
        foreach (var d in docs)
        {
            sb.AppendLine($"--- {d.Codigo} ---");
            sb.AppendLine($"Título: {d.Titulo}");
            sb.AppendLine($"Área: {d.Area}");
            if (!string.IsNullOrWhiteSpace(d.Observaciones))
                sb.AppendLine($"Contenido: {d.Observaciones}");
            sb.AppendLine();
        }
        return sb.ToString();
    }
}
