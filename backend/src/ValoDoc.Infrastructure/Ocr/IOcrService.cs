namespace ValoDoc.Infrastructure.Ocr;

public interface IOcrService
{
    /// <summary>
    /// Extrae texto de un stream de bytes. La implementación decide cómo procesarlo
    /// según content type (PDF, imagen, Word, etc.).
    /// </summary>
    Task<OcrResult> ExtractTextAsync(Stream input, string fileName, string contentType, CancellationToken ct = default);

    string EngineName { get; }
}

public record OcrResult(
    string Text,
    string Engine,
    double Confidence,
    int CharCount,
    TimeSpan Elapsed);
