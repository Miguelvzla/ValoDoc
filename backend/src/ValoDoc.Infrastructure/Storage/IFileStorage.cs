namespace ValoDoc.Infrastructure.Storage;

public interface IFileStorage
{
    /// <summary>
    /// Saves a stream and returns the storage key (relative path) to use for retrieval.
    /// </summary>
    Task<string> SaveAsync(Stream stream, string originalFileName, string prefix, CancellationToken ct = default);

    /// <summary>
    /// Opens a stream for reading. Throws FileNotFoundException if not present.
    /// </summary>
    Task<FileStream> OpenReadAsync(string storageKey, CancellationToken ct = default);

    /// <summary>
    /// Returns metadata for a stored file.
    /// </summary>
    Task<StoredFileInfo> GetInfoAsync(string storageKey, CancellationToken ct = default);
}

public record StoredFileInfo(string OriginalFileName, string ContentType, long SizeBytes);
