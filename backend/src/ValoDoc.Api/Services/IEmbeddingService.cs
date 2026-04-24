namespace ValoDoc.Api.Services;

public interface IEmbeddingService
{
    bool IsEnabled { get; }
    Task<float[]> EmbedAsync(string text, CancellationToken ct);
}
