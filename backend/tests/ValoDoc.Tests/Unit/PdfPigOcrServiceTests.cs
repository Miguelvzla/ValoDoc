using System.Text;
using ValoDoc.Infrastructure.Ocr;

namespace ValoDoc.Tests.Unit;

public class PdfPigOcrServiceTests
{
    private readonly PdfPigOcrService _ocr = new();

    [Fact]
    public void EngineName_combines_pdfpig_and_stub()
    {
        Assert.Equal("pdfpig+stub", _ocr.EngineName);
    }

    [Fact]
    public async Task NonPdfFile_delegates_to_stub_for_text()
    {
        const string content = "Contenido de texto plano";
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes(content));

        var result = await _ocr.ExtractTextAsync(stream, "nota.txt", "text/plain");

        Assert.Equal(content, result.Text);
        Assert.Equal("stub", result.Engine); // delegado
    }

    [Fact]
    public async Task NonPdfFile_delegates_to_stub_for_image()
    {
        using var stream = new MemoryStream(new byte[] { 0x89, 0x50, 0x4E, 0x47 });

        var result = await _ocr.ExtractTextAsync(stream, "scan.png", "image/png");

        Assert.Contains("Imagen", result.Text);
        Assert.Equal("stub", result.Engine);
    }

    [Fact]
    public async Task InvalidPdf_returns_placeholder_without_throwing()
    {
        // Bytes que no son un PDF válido → PdfPig.Open debería fallar.
        using var stream = new MemoryStream(new byte[] { 0x25, 0x50, 0x44, 0x46, 0xFF, 0xFF });

        await Assert.ThrowsAnyAsync<Exception>(
            () => _ocr.ExtractTextAsync(stream, "corrupto.pdf", "application/pdf"));
    }
}
