using Anthropic;
using Anthropic.Models.Messages;
using Microsoft.Extensions.Configuration;

namespace ValoDoc.Api.Services;

public class ClaudeAiService : IAiService
{
    public bool IsMock => false;

    private readonly AnthropicClient _client;
    private readonly string _model;
    private readonly ILogger<ClaudeAiService> _logger;

    public ClaudeAiService(IConfiguration configuration, ILogger<ClaudeAiService> logger)
    {
        var apiKey = configuration["Anthropic:ApiKey"]
            ?? throw new InvalidOperationException("Missing Anthropic:ApiKey");
        _model = configuration["Anthropic:Model"] ?? "claude-opus-4-7";
        _client = new AnthropicClient { ApiKey = apiKey };
        _logger = logger;
    }

    public async Task<ChatAnswer> ChatAsync(string question, IReadOnlyList<AiDocContext> docs, CancellationToken ct)
    {
        var systemPrompt = BuildChatSystemPrompt(docs);
        var response = await _client.Messages.Create(new MessageCreateParams
        {
            Model = _model,
            MaxTokens = 2048,
            System = systemPrompt,
            Messages = new List<MessageParam>
            {
                new() { Role = Role.User, Content = question },
            },
        }, cancellationToken: ct);

        var answerText = ExtractText(response);
        return new ChatAnswer(
            answerText,
            docs.Select(d => new AiDocCitation(d.Id, d.Codigo, d.Titulo)).ToList());
    }

    public async Task<string> SummarizeAsync(string titulo, string? observaciones, CancellationToken ct)
    {
        var system =
            "Sos un asistente del banco. Tu tarea es generar un resumen ejecutivo claro y breve (máx 4 líneas) " +
            "en español rioplatense neutral-formal. Destacá el propósito del documento y a quién aplica. " +
            "NO inventes datos que no estén en el insumo.";

        var user = $"Título: {titulo}\n\nContenido disponible:\n{observaciones ?? "(sin observaciones)"}";

        var response = await _client.Messages.Create(new MessageCreateParams
        {
            Model = _model,
            MaxTokens = 512,
            System = system,
            Messages = new List<MessageParam>
            {
                new() { Role = Role.User, Content = user },
            },
        }, cancellationToken: ct);

        return ExtractText(response);
    }

    public async Task<string> GenerateDraftAsync(string tipoDocumento, string objetivo, CancellationToken ct)
    {
        var system =
            "Sos un asistente normativo del banco. Generás borradores iniciales de documentación institucional " +
            "siguiendo la estructura BCRA: 1) Objetivo, 2) Alcance, 3) Responsabilidades, 4) Desarrollo / Procedimiento, " +
            "5) Controles. Usá Markdown con títulos jerárquicos. Tono formal rioplatense. " +
            "NO inventes circulares BCRA ni referencias específicas que no te hayan dado. " +
            "Dejá comentarios marcados con [COMPLETAR] donde falten datos.";

        var user = $"Tipo: {tipoDocumento}\n\nObjetivo del documento:\n{objetivo}";

        var response = await _client.Messages.Create(new MessageCreateParams
        {
            Model = _model,
            MaxTokens = 2048,
            System = system,
            Messages = new List<MessageParam>
            {
                new() { Role = Role.User, Content = user },
            },
        }, cancellationToken: ct);

        return ExtractText(response);
    }

    private static string BuildChatSystemPrompt(IReadOnlyList<AiDocContext> docs)
    {
        var sb = new System.Text.StringBuilder();
        sb.AppendLine("Sos el asistente documental de ValoDoc, sistema de gestión documental del banco VALO.");
        sb.AppendLine("Respondés en español rioplatense neutral-formal, con precisión de analista bancario.");
        sb.AppendLine();
        sb.AppendLine("REGLAS:");
        sb.AppendLine("1. Respondé ÚNICAMENTE con información presente en los documentos del contexto.");
        sb.AppendLine("2. No uses conocimiento general, memoria del modelo, internet ni supuestos para completar huecos.");
        sb.AppendLine("3. Si la información no está en los documentos, decilo explícitamente. No inventes.");
        sb.AppendLine("4. Al citar, mencioná el CÓDIGO del documento (ej: PRO-CRED-001).");
        sb.AppendLine("5. No cites documentos que no aparezcan en el contexto.");
        sb.AppendLine("6. Usá listas cuando ayude a la claridad.");
        sb.AppendLine("7. Si la pregunta excede el alcance documental, sugerí con quién consultar.");
        sb.AppendLine();

        if (docs.Count == 0)
        {
            sb.AppendLine("CONTEXTO: No se encontraron documentos relevantes por términos clave.");
        }
        else
        {
            sb.AppendLine($"CONTEXTO ({docs.Count} documento{(docs.Count == 1 ? "" : "s")} potencialmente relevante{(docs.Count == 1 ? "" : "s")}):");
            sb.AppendLine();
            foreach (var d in docs)
            {
                sb.AppendLine($"--- {d.Codigo} ---");
                sb.AppendLine($"Título: {d.Titulo}");
                sb.AppendLine($"Área: {d.Area}");
                if (!string.IsNullOrWhiteSpace(d.Observaciones))
                    sb.AppendLine($"Observaciones: {d.Observaciones}");
                sb.AppendLine();
            }
        }

        return sb.ToString();
    }

    private static string ExtractText(Message response)
    {
        var parts = new List<string>();
        foreach (var block in response.Content)
        {
            if (block.TryPickText(out var textBlock))
                parts.Add(textBlock.Text);
        }
        return string.Join("\n\n", parts).Trim();
    }
}
