using Microsoft.Extensions.Configuration;

namespace ValoDoc.Infrastructure.Storage;

public class LocalFileStorage : IFileStorage
{
    private readonly string _rootPath;

    public LocalFileStorage(IConfiguration configuration)
    {
        _rootPath = configuration["Storage:LocalPath"]
            ?? Path.Combine(Directory.GetCurrentDirectory(), "storage");

        Directory.CreateDirectory(_rootPath);
    }

    public async Task<string> SaveAsync(Stream stream, string originalFileName, string prefix, CancellationToken ct = default)
    {
        var id = Guid.NewGuid().ToString("N");
        var ext = Path.GetExtension(originalFileName);
        var safeName = $"{id}{ext}";

        var relativeDir = prefix.Replace('\\', '/').TrimStart('/');
        var absoluteDir = Path.Combine(_rootPath, relativeDir);
        Directory.CreateDirectory(absoluteDir);

        var absolutePath = Path.Combine(absoluteDir, safeName);
        var metaPath = absolutePath + ".meta";

        using (var fileStream = new FileStream(absolutePath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
        {
            await stream.CopyToAsync(fileStream, ct);
        }

        await File.WriteAllTextAsync(metaPath, $"{originalFileName}\n{GuessContentType(ext)}", ct);

        return $"{relativeDir}/{safeName}".TrimStart('/');
    }

    public Task<FileStream> OpenReadAsync(string storageKey, CancellationToken ct = default)
    {
        var absolutePath = Path.Combine(_rootPath, storageKey.Replace('/', Path.DirectorySeparatorChar));
        if (!File.Exists(absolutePath)) throw new FileNotFoundException($"Storage key not found: {storageKey}");
        return Task.FromResult(new FileStream(absolutePath, FileMode.Open, FileAccess.Read, FileShare.Read, 4096, useAsync: true));
    }

    public async Task<StoredFileInfo> GetInfoAsync(string storageKey, CancellationToken ct = default)
    {
        var absolutePath = Path.Combine(_rootPath, storageKey.Replace('/', Path.DirectorySeparatorChar));
        if (!File.Exists(absolutePath)) throw new FileNotFoundException($"Storage key not found: {storageKey}");

        var metaPath = absolutePath + ".meta";
        string originalName = Path.GetFileName(absolutePath);
        string contentType = "application/octet-stream";

        if (File.Exists(metaPath))
        {
            var lines = await File.ReadAllLinesAsync(metaPath, ct);
            if (lines.Length >= 1) originalName = lines[0];
            if (lines.Length >= 2) contentType = lines[1];
        }

        var fileInfo = new FileInfo(absolutePath);
        return new StoredFileInfo(originalName, contentType, fileInfo.Length);
    }

    private static string GuessContentType(string extension) => extension.ToLowerInvariant() switch
    {
        ".pdf" => "application/pdf",
        ".doc" => "application/msword",
        ".docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ".ppt" => "application/vnd.ms-powerpoint",
        ".pptx" => "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ".png" => "image/png",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".vsdx" => "application/vnd.visio",
        ".txt" => "text/plain",
        _ => "application/octet-stream"
    };
}
