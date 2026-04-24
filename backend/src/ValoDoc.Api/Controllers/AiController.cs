using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Services;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Controllers;

[ApiController]
[Route("api/ai")]
public class AiController : ControllerBase
{
    private const string NoGroundedAnswer =
        "No encontré documentación suficiente en ValoDoc para responder con respaldo documental. " +
        "Cargá o indexá documentos relacionados, o reformulá la consulta con términos del repositorio documental.";

    private readonly ValoDocDbContext _db;
    private readonly IAiService _ai;
    private readonly IRagIndexService _rag;
    private readonly AppAccessService _access;
    private readonly ILogger<AiController> _logger;

    public AiController(
        ValoDocDbContext db,
        IAiService ai,
        IRagIndexService rag,
        AppAccessService access,
        ILogger<AiController> logger)
    {
        _db = db;
        _ai = ai;
        _rag = rag;
        _access = access;
        _logger = logger;
    }

    [HttpPost("chat")]
    public async Task<ActionResult<ChatResponseDto>> Chat(
        [FromBody] ChatRequest request,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Question))
            return BadRequest(new { error = "Pregunta vacía" });

        var keywords = ExtractKeywords(request.Question);
        var docs = await FindRelevantDocumentsAsync(request.Question, keywords, limit: 6, ct);

        if (docs.Count == 0)
        {
            _logger.LogInformation("AI chat blocked because no grounded ValoDoc context was found");
            return Ok(new ChatResponseDto(NoGroundedAnswer, [], _ai.IsMock));
        }

        try
        {
            var result = await _ai.ChatAsync(request.Question, docs, ct);
            return Ok(new ChatResponseDto(result.Answer,
                result.Sources.Select(s => new CitationDto(s.Id, s.Codigo, s.Titulo)).ToList(),
                _ai.IsMock));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error calling AI service");
            return StatusCode(502, new { error = "El asistente no está disponible. Probá más tarde." });
        }
    }

    [HttpPost("rag/reindex")]
    public async Task<ActionResult<object>> Reindex(CancellationToken ct)
    {
        if (!await _access.CanRunOperationalAiAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden reindexar RAG.");

        if (!_rag.IsEnabled)
            return BadRequest(new { error = "RAG vectorial no está habilitado. Configurá Rag:Provider=qdrant y Embeddings:Provider=ollama." });

        var count = await _rag.ReindexAsync(ct);
        return Ok(new { indexed = count });
    }

    [HttpPost("summarize/{documentId:guid}")]
    public async Task<ActionResult<SummarizeResponseDto>> Summarize(Guid documentId, CancellationToken ct)
    {
        var doc = await _db.Documents.AsNoTracking()
            .FirstOrDefaultAsync(d => d.Id == documentId, ct);
        if (doc is null) return NotFound();

        try
        {
            var summary = await _ai.SummarizeAsync(doc.Titulo, doc.Observaciones, ct);
            return Ok(new SummarizeResponseDto(summary, _ai.IsMock));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error summarizing document {DocumentId}", documentId);
            return StatusCode(502, new { error = "No se pudo generar el resumen" });
        }
    }

    [HttpPost("draft")]
    public async Task<ActionResult<GenerateDraftResponseDto>> Draft(
        [FromBody] GenerateDraftRequest request,
        CancellationToken ct)
    {
        if (!await _access.CanManageDocumentsAsync(ct))
            return _access.Forbidden("Solo Procesos o Admin sistema pueden generar borradores documentales.");

        if (string.IsNullOrWhiteSpace(request.Tipo) || string.IsNullOrWhiteSpace(request.Objetivo))
            return BadRequest(new { error = "Tipo y objetivo son obligatorios" });

        try
        {
            var draft = await _ai.GenerateDraftAsync(request.Tipo, request.Objetivo, ct);
            return Ok(new GenerateDraftResponseDto(draft, _ai.IsMock));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating draft");
            return StatusCode(502, new { error = "No se pudo generar el borrador" });
        }
    }

    private static IReadOnlyList<string> ExtractKeywords(string question)
    {
        var stopwords = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "el","la","los","las","un","una","unos","unas","de","del","a","al","en","y","o","que","qué",
            "por","para","con","sin","sobre","me","te","se","su","sus","es","son","lo","ser","está","hay",
            "cómo","como","cuál","cuando","cuándo","dónde","donde","mi","tu","este","esta","eso","eso",
            "hacer","tener","puede","pueden","debe","deben","qué","quién","quien","cual","cuales","cuáles"
        };
        return question
            .Split(new[] { ' ', ',', '.', '?', '¿', '!', '¡', ';', ':', '\t', '\n' },
                StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length >= 4 && !stopwords.Contains(w))
            .Select(w => w.Trim().ToLowerInvariant())
            .Distinct()
            .Take(8)
            .ToList();
    }

    private async Task<IReadOnlyList<AiDocContext>> FindRelevantDocumentsAsync(
        string question,
        IReadOnlyList<string> keywords,
        int limit,
        CancellationToken ct)
    {
        if (_rag.IsEnabled)
        {
            var vectorIds = await _rag.SearchAsync(question, limit, ct);
            if (vectorIds.Count > 0)
            {
                var vectorDocs = await LoadDocContextsAsync(vectorIds, ct);
                if (vectorDocs.Count > 0)
                    return vectorDocs;
            }
        }

        if (keywords.Count == 0) return [];

        // Para MVP materializamos y scoreamos client-side (catálogo chico).
        // Cuando escale: migrar a full-text search / vectors.
        var candidates = await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Where(d => d.Estado != DocumentStatus.Obsolete)
            .Select(d => new
            {
                d.Id, d.Codigo, d.Titulo, AreaNombre = d.Area.Nombre, d.Observaciones
            })
            .ToListAsync(ct);

        var scored = candidates
            .Select(d => new
            {
                Doc = d,
                Score = ScoreMatch(d.Titulo, d.Codigo, d.Observaciones, keywords)
            })
            .Where(x => x.Score > 0)
            .OrderByDescending(x => x.Score)
            .Take(limit)
            .Select(x => new AiDocContext(x.Doc.Id, x.Doc.Codigo, x.Doc.Titulo, x.Doc.AreaNombre, x.Doc.Observaciones))
            .ToList();

        return scored;
    }

    private async Task<IReadOnlyList<AiDocContext>> LoadDocContextsAsync(
        IReadOnlyList<Guid> ids,
        CancellationToken ct)
    {
        var order = ids.Select((id, index) => new { id, index }).ToDictionary(x => x.id, x => x.index);
        var docs = await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Versiones)
            .Where(d => ids.Contains(d.Id) && d.Estado != DocumentStatus.Obsolete)
            .ToListAsync(ct);

        return docs
            .OrderBy(d => order[d.Id])
            .Select(d =>
            {
                var extracted = d.Versiones
                    .OrderByDescending(v => v.FechaCreacion)
                    .Select(v => v.TextoExtraido)
                    .FirstOrDefault(t => !string.IsNullOrWhiteSpace(t));
                var context = string.Join("\n\n", new[] { d.Observaciones, extracted }.Where(s => !string.IsNullOrWhiteSpace(s)));
                return new AiDocContext(d.Id, d.Codigo, d.Titulo, d.Area.Nombre, context);
            })
            .ToList();
    }

    private static int ScoreMatch(string titulo, string codigo, string? observaciones, IReadOnlyList<string> keywords)
    {
        int score = 0;
        var t = titulo.ToLowerInvariant();
        var c = codigo.ToLowerInvariant();
        var o = observaciones?.ToLowerInvariant() ?? string.Empty;
        foreach (var k in keywords)
        {
            if (c.Contains(k)) score += 3;
            if (t.Contains(k)) score += 2;
            if (o.Contains(k)) score += 1;
        }
        return score;
    }
}
