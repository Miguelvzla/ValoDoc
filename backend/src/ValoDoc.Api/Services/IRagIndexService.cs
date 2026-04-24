namespace ValoDoc.Api.Services;

public interface IRagIndexService
{
    bool IsEnabled { get; }
    Task<int> ReindexAsync(CancellationToken ct);
    Task<IReadOnlyList<Guid>> SearchAsync(string question, int limit, CancellationToken ct);
}
