namespace ValoDoc.Api.Services;

public class DisabledEmbeddingService : IEmbeddingService
{
    public bool IsEnabled => false;

    public Task<float[]> EmbedAsync(string text, CancellationToken ct) =>
        Task.FromResult(Array.Empty<float>());
}
