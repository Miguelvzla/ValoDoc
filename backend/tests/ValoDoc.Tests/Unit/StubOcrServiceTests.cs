using System.Text;
using ValoDoc.Infrastructure.Ocr;

namespace ValoDoc.Tests.Unit;

public class StubOcrServiceTests
{
    private readonly StubOcrService _ocr = new();

    [Fact]
    public void EngineName_is_stub()
    {
        Assert.Equal("stub", _ocr.EngineName);
    }

    [Fact]
    public async Task TxtFile_extracts_content_with_full_confidence()
    {
        const string content = "Este es un documento de prueba.\nCon dos líneas.";
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes(content));

        var result = await _ocr.ExtractTextAsync(stream, "prueba.txt", "text/plain");

        Assert.Equal(content, result.Text);
        Assert.Equal(1.0, result.Confidence);
        Assert.Equal(content.Length, result.CharCount);
        Assert.Equal("stub", result.Engine);
    }

    [Fact]
    public async Task PdfFile_returns_placeholder_with_zero_confidence()
    {
        var bytes = new byte[] { 0x25, 0x50, 0x44, 0x46 }; // "%PDF"
        using var stream = new MemoryStream(bytes);

        var result = await _ocr.ExtractTextAsync(stream, "manual.pdf", "application/pdf");

        Assert.Contains("[OCR STUB]", result.Text);
        Assert.Contains("PDF", result.Text);
        Assert.Equal(0.0, result.Confidence);
    }

    [Fact]
    public async Task ImageFile_returns_placeholder()
    {
        using var stream = new MemoryStream(new byte[] { 0x89, 0x50, 0x4E, 0x47 });

        var result = await _ocr.ExtractTextAsync(stream, "scan.png", "image/png");

        Assert.Contains("Imagen", result.Text);
        Assert.Equal(0.0, result.Confidence);
    }

    [Fact]
    public async Task UnsupportedType_returns_placeholder()
    {
        using var stream = new MemoryStream(new byte[] { 0x00 });

        var result = await _ocr.ExtractTextAsync(stream, "algo.xlsx", "application/vnd.ms-excel");

        Assert.Contains("no soportado", result.Text);
        Assert.Equal(0.0, result.Confidence);
    }

    [Fact]
    public async Task MarkdownFile_is_treated_as_text()
    {
        const string md = "# Título\n\nPárrafo.";
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes(md));

        var result = await _ocr.ExtractTextAsync(stream, "nota.md", "text/markdown");

        Assert.Equal(md, result.Text);
        Assert.Equal(1.0, result.Confidence);
    }
}
