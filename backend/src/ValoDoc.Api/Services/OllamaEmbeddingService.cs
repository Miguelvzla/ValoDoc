using System.Text;
using System.Text.Json;

namespace ValoDoc.Api.Services;

public class OllamaEmbeddingService : IEmbeddingService
{
    public bool IsEnabled => true;

    private readonly HttpClient _http;
    private readonly string _model;

    public OllamaEmbeddingService(HttpClient http, IConfiguration configuration)
    {
        _http = http;
        _http.BaseAddress = new Uri(configuration["Ollama:BaseUrl"] ?? "http://localhost:11434");
        _model = configuration["Ollama:EmbeddingModel"] ?? "nomic-embed-text";
    }

    public async Task<float[]> EmbedAsync(string text, CancellationToken ct)
    {
        var body = new { model = _model, input = text };
        using var content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        using var response = await _http.PostAsync("/api/embed", content, ct);
        response.EnsureSuccessStatusCode();

        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var json = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
        var embeddings = json.RootElement.GetProperty("embeddings");
        if (embeddings.GetArrayLength() == 0) return [];

        return embeddings[0].EnumerateArray()
            .Select(v => v.GetSingle())
            .ToArray();
    }
}
