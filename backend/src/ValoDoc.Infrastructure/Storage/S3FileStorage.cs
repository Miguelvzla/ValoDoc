using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace ValoDoc.Infrastructure.Storage;

/// <summary>
/// Implementación S3-compatible (MinIO local o Azure Blob / AWS S3 en prod).
/// Guarda cada archivo con metadata original-filename y content-type, y devuelve
/// el key como <c>prefix/guid.ext</c>. Versionado se habilita a nivel bucket.
/// </summary>
public class S3FileStorage : IFileStorage
{
    private readonly IAmazonS3 _s3;
    private readonly string _bucket;
    private readonly ILogger<S3FileStorage> _logger;

    public S3FileStorage(IConfiguration configuration, ILogger<S3FileStorage> logger)
    {
        var endpoint = configuration["Storage:S3:Endpoint"]
            ?? throw new InvalidOperationException("Missing Storage:S3:Endpoint");
        var accessKey = configuration["Storage:S3:AccessKey"]
            ?? throw new InvalidOperationException("Missing Storage:S3:AccessKey");
        var secretKey = configuration["Storage:S3:SecretKey"]
            ?? throw new InvalidOperationException("Missing Storage:S3:SecretKey");
        _bucket = configuration["Storage:S3:Bucket"]
            ?? throw new InvalidOperationException("Missing Storage:S3:Bucket");

        var config = new AmazonS3Config
        {
            ServiceURL = endpoint,
            ForcePathStyle = true, // requerido para MinIO
            UseHttp = endpoint.StartsWith("http://", StringComparison.OrdinalIgnoreCase),
            AuthenticationRegion = configuration["Storage:S3:Region"] ?? "us-east-1",
        };

        _s3 = new AmazonS3Client(accessKey, secretKey, config);
        _logger = logger;
    }

    public async Task<string> SaveAsync(Stream stream, string originalFileName, string prefix, CancellationToken ct = default)
    {
        var ext = Path.GetExtension(originalFileName);
        var id = Guid.NewGuid().ToString("N");
        var key = $"{prefix.Trim('/')}/{id}{ext}";
        var contentType = GuessContentType(ext);

        var request = new PutObjectRequest
        {
            BucketName = _bucket,
            Key = key,
            InputStream = stream,
            ContentType = contentType,
            AutoCloseStream = false,
        };
        request.Metadata.Add("original-filename", Uri.EscapeDataString(originalFileName));
        request.Metadata.Add("uploaded-at", DateTimeOffset.UtcNow.ToString("O"));

        var response = await _s3.PutObjectAsync(request, ct);
        _logger.LogInformation("Uploaded {Key} ({Size} bytes) to S3 bucket {Bucket}, VersionId={VersionId}",
            key, stream.Length, _bucket, response.VersionId ?? "(none)");

        return key;
    }

    public async Task<FileStream> OpenReadAsync(string storageKey, CancellationToken ct = default)
    {
        // Descargamos el objeto a un archivo temporal y devolvemos el stream.
        // Así preservamos la interfaz IFileStorage.OpenReadAsync que retorna FileStream.
        var tempPath = Path.Combine(Path.GetTempPath(), $"valodoc_{Guid.NewGuid():N}");

        try
        {
            var request = new GetObjectRequest { BucketName = _bucket, Key = storageKey };
            using var response = await _s3.GetObjectAsync(request, ct);
            await using (var fileStream = File.Create(tempPath))
            {
                await response.ResponseStream.CopyToAsync(fileStream, ct);
            }
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            throw new FileNotFoundException($"S3 key not found: {storageKey}", storageKey);
        }

        // FileOptions.DeleteOnClose → el archivo se borra automáticamente al cerrar el stream
        return new FileStream(
            tempPath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read,
            bufferSize: 4096,
            options: FileOptions.DeleteOnClose | FileOptions.Asynchronous);
    }

    public async Task<StoredFileInfo> GetInfoAsync(string storageKey, CancellationToken ct = default)
    {
        try
        {
            var request = new GetObjectMetadataRequest { BucketName = _bucket, Key = storageKey };
            var metadata = await _s3.GetObjectMetadataAsync(request, ct);

            var originalFileName = Path.GetFileName(storageKey);
            var rawName = metadata.Metadata["original-filename"];
            if (!string.IsNullOrEmpty(rawName))
            {
                try { originalFileName = Uri.UnescapeDataString(rawName); } catch { }
            }

            return new StoredFileInfo(
                originalFileName,
                metadata.Headers.ContentType ?? "application/octet-stream",
                metadata.ContentLength);
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            throw new FileNotFoundException($"S3 key not found: {storageKey}", storageKey);
        }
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
