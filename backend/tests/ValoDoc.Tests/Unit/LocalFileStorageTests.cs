using System.Text;
using Microsoft.Extensions.Configuration;
using ValoDoc.Infrastructure.Storage;

namespace ValoDoc.Tests.Unit;

public class LocalFileStorageTests : IDisposable
{
    private readonly string _tempRoot;
    private readonly LocalFileStorage _storage;

    public LocalFileStorageTests()
    {
        _tempRoot = Path.Combine(Path.GetTempPath(), $"valodoc-test-{Guid.NewGuid():N}");
        Directory.CreateDirectory(_tempRoot);

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Storage:LocalPath"] = _tempRoot,
            })
            .Build();

        _storage = new LocalFileStorage(config);
    }

    [Fact]
    public async Task SaveAsync_persists_bytes_and_returns_prefixed_key()
    {
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes("contenido"));

        var key = await _storage.SaveAsync(stream, "documento.pdf", "docs/abc");

        Assert.StartsWith("docs/abc/", key);
        Assert.EndsWith(".pdf", key);
        var onDisk = Path.Combine(_tempRoot, key.Replace('/', Path.DirectorySeparatorChar));
        Assert.True(File.Exists(onDisk));
        Assert.Equal("contenido", await File.ReadAllTextAsync(onDisk));
    }

    [Fact]
    public async Task OpenReadAsync_returns_bytes_for_stored_file()
    {
        using var input = new MemoryStream(Encoding.UTF8.GetBytes("hola mundo"));
        var key = await _storage.SaveAsync(input, "saludo.txt", "tests");

        await using var stream = await _storage.OpenReadAsync(key);
        using var reader = new StreamReader(stream);
        var content = await reader.ReadToEndAsync();

        Assert.Equal("hola mundo", content);
    }

    [Fact]
    public async Task GetInfoAsync_returns_original_filename_and_content_type()
    {
        using var input = new MemoryStream(new byte[] { 1, 2, 3 });
        var key = await _storage.SaveAsync(input, "reporte.pdf", "meta");

        var info = await _storage.GetInfoAsync(key);

        Assert.Equal("reporte.pdf", info.OriginalFileName);
        Assert.Equal("application/pdf", info.ContentType);
        Assert.Equal(3, info.SizeBytes);
    }

    [Fact]
    public async Task OpenReadAsync_throws_when_key_missing()
    {
        await Assert.ThrowsAsync<FileNotFoundException>(() =>
            _storage.OpenReadAsync("no-existe/clave.txt"));
    }

    public void Dispose()
    {
        try { Directory.Delete(_tempRoot, recursive: true); } catch { }
    }
}
