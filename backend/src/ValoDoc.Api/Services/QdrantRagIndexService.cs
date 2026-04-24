using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ValoDoc.Domain.Enums;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Api.Services;

public class QdrantRagIndexService : IRagIndexService
{
    public bool IsEnabled => _embeddings.IsEnabled && _enabled;

    private readonly ValoDocDbContext _db;
    private readonly IEmbeddingService _embeddings;
    private readonly HttpClient _http;
    private readonly string _collection;
    private readonly bool _enabled;

    public QdrantRagIndexService(
        ValoDocDbContext db,
        IEmbeddingService embeddings,
        HttpClient http,
        IConfiguration configuration)
    {
        _db = db;
        _embeddings = embeddings;
        _http = http;
        _http.BaseAddress = new Uri(configuration["Qdrant:BaseUrl"] ?? "http://localhost:6333");
        _collection = configuration["Qdrant:Collection"] ?? "valodoc_documents";
        _enabled = string.Equals(configuration["Rag:Provider"], "qdrant", StringComparison.OrdinalIgnoreCase);
    }

    public async Task<int> ReindexAsync(CancellationToken ct)
    {
        if (!IsEnabled) return 0;

        var docs = await _db.Documents
            .AsNoTracking()
            .Include(d => d.Area)
            .Include(d => d.Macroproceso)
            .Include(d => d.Proceso)
            .Include(d => d.Subproceso)
            .Include(d => d.Producto)
            .Include(d => d.Versiones)
            .Where(d => d.Estado != DocumentStatus.Obsolete)
            .OrderBy(d => d.Codigo)
            .ToListAsync(ct);

        if (docs.Count == 0) return 0;

        var firstText = BuildSearchText(docs[0]);
        var firstVector = await _embeddings.EmbedAsync(firstText, ct);
        if (firstVector.Length == 0) return 0;

        await EnsureCollectionAsync(firstVector.Length, ct);
        await UpsertAsync(docs[0], firstText, firstVector, ct);

        var indexed = 1;
        foreach (var doc in docs.Skip(1))
        {
            var text = BuildSearchText(doc);
            var vector = await _embeddings.EmbedAsync(text, ct);
            if (vector.Length == 0) continue;
            await UpsertAsync(doc, text, vector, ct);
            indexed++;
        }

        return indexed;
    }

    public async Task<IReadOnlyList<Guid>> SearchAsync(string question, int limit, CancellationToken ct)
    {
        if (!IsEnabled || string.IsNullOrWhiteSpace(question)) return [];

        var vector = await _embeddings.EmbedAsync(question, ct);
        if (vector.Length == 0) return [];

        var body = new
        {
            vector,
            limit,
            with_payload = true,
        };

        using var content = Json(body);
        using var response = await _http.PostAsync($"/collections/{_collection}/points/search", content, ct);
        if (!response.IsSuccessStatusCode) return [];

        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var json = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
        if (!json.RootElement.TryGetProperty("result", out var result)) return [];

        var ids = new List<Guid>();
        foreach (var item in result.EnumerateArray())
        {
            if (item.TryGetProperty("id", out var idProp) &&
                Guid.TryParse(idProp.GetString(), out var id))
            {
                ids.Add(id);
            }
        }

        return ids;
    }

    private async Task EnsureCollectionAsync(int vectorSize, CancellationToken ct)
    {
        var body = new
        {
            vectors = new
            {
                size = vectorSize,
                distance = "Cosine",
            },
        };

        using var content = Json(body);
        using var response = await _http.PutAsync($"/collections/{_collection}", content, ct);
        response.EnsureSuccessStatusCode();
    }

    private async Task UpsertAsync(
        ValoDoc.Domain.Entities.Document doc,
        string text,
        float[] vector,
        CancellationToken ct)
    {
        var body = new
        {
            points = new[]
            {
                new
                {
                    id = doc.Id,
                    vector,
                    payload = new
                    {
                        doc.Id,
                        doc.Codigo,
                        doc.Titulo,
                        Area = doc.Area.Nombre,
                        Macroproceso = doc.Macroproceso?.Nombre,
                        Proceso = doc.Proceso?.Nombre,
                        Subproceso = doc.Subproceso?.Nombre,
                        Producto = doc.Producto?.Nombre,
                        Text = text.Length > 2000 ? text[..2000] : text,
                    },
                },
            },
        };

        using var content = Json(body);
        using var response = await _http.PutAsync($"/collections/{_collection}/points?wait=true", content, ct);
        response.EnsureSuccessStatusCode();
    }

    private static StringContent Json(object value) =>
        new(JsonSerializer.Serialize(value), Encoding.UTF8, "application/json");

    private static string BuildSearchText(ValoDoc.Domain.Entities.Document doc)
    {
        var sb = new StringBuilder();
        sb.AppendLine(doc.Codigo);
        sb.AppendLine(doc.Titulo);
        sb.AppendLine(doc.Tipo.ToString());
        sb.AppendLine(doc.Area.Nombre);
        sb.AppendLine(doc.Macroproceso?.Nombre);
        sb.AppendLine(doc.Proceso?.Nombre);
        sb.AppendLine(doc.Subproceso?.Nombre);
        sb.AppendLine(doc.Producto?.Nombre);
        sb.AppendLine(doc.Tags);
        sb.AppendLine(doc.SistemaAplicacion);
        sb.AppendLine(doc.Observaciones);

        foreach (var version in doc.Versiones.OrderByDescending(v => v.FechaCreacion).Take(3))
        {
            if (!string.IsNullOrWhiteSpace(version.TextoExtraido))
                sb.AppendLine(version.TextoExtraido.Length > 6000 ? version.TextoExtraido[..6000] : version.TextoExtraido);
        }

        return sb.ToString();
    }
}
