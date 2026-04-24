using System.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Tesseract;
using UglyToad.PdfPig;

namespace ValoDoc.Infrastructure.Ocr;

/// <summary>
/// OCR real:
///   - PDFs con capa de texto → PdfPig extrae texto página por página
///   - Imágenes (.png/.jpg/.tiff) → Tesseract reconoce texto
///   - PDFs escaneados → primero PdfPig (por si tienen capa), sino Tesseract
///     tras rasterizar (rasterización pendiente → placeholder)
///   - Resto → delega al stub
/// </summary>
public class TesseractOcrService : IOcrService, IDisposable
{
    public string EngineName => "tesseract+pdfpig";

    private readonly StubOcrService _stub = new();
    private readonly ILogger<TesseractOcrService> _logger;
    private readonly string _tessdataPath;
    private readonly string _language;
    private TesseractEngine? _engine;
    private readonly object _engineLock = new();

    public TesseractOcrService(IConfiguration configuration, ILogger<TesseractOcrService> logger)
    {
        _logger = logger;
        _tessdataPath = configuration["Ocr:TessdataPath"]
            ?? Path.Combine(AppContext.BaseDirectory, "tessdata");
        _language = configuration["Ocr:Language"] ?? "spa+eng";
    }

    private TesseractEngine GetEngine()
    {
        // Creación perezosa + lock. TesseractEngine NO es thread-safe para Process().
        if (_engine is not null) return _engine;
        lock (_engineLock)
        {
            if (_engine is not null) return _engine;
            if (!Directory.Exists(_tessdataPath))
                throw new DirectoryNotFoundException(
                    $"tessdata path no existe: {_tessdataPath}. Descargá spa.traineddata/eng.traineddata.");
            _engine = new TesseractEngine(_tessdataPath, _language, EngineMode.Default);
            _logger.LogInformation("Tesseract engine creado con idioma {Lang} desde {Path}",
                _language, _tessdataPath);
            return _engine;
        }
    }

    public async Task<OcrResult> ExtractTextAsync(
        Stream input,
        string fileName,
        string contentType,
        CancellationToken ct = default)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        var sw = Stopwatch.StartNew();

        // PDF: primero intentamos PdfPig (PDFs con texto), sino queda como escaneado
        if (ext == ".pdf")
        {
            return await ExtractFromPdfAsync(input, fileName, sw, ct);
        }

        // Imagen: Tesseract
        if (IsImage(ext, contentType))
        {
            return await Task.Run(() => ExtractFromImage(input, fileName, sw), ct);
        }

        // Resto: delega al stub
        return await _stub.ExtractTextAsync(input, fileName, contentType, ct);
    }

    private async Task<OcrResult> ExtractFromPdfAsync(Stream input, string fileName, Stopwatch sw, CancellationToken ct)
    {
        Stream pdfStream = input;
        MemoryStream? temp = null;
        if (!input.CanSeek)
        {
            temp = new MemoryStream();
            await input.CopyToAsync(temp, ct);
            temp.Position = 0;
            pdfStream = temp;
        }

        try
        {
            using var document = PdfDocument.Open(pdfStream);
            var sb = new System.Text.StringBuilder();
            int pages = document.NumberOfPages;

            for (int i = 1; i <= pages; i++)
            {
                ct.ThrowIfCancellationRequested();
                var page = document.GetPage(i);
                if (!string.IsNullOrWhiteSpace(page.Text))
                {
                    sb.AppendLine($"--- Página {i} ---");
                    sb.AppendLine(page.Text);
                    sb.AppendLine();
                }
            }

            var text = sb.ToString();
            sw.Stop();

            if (!string.IsNullOrWhiteSpace(text))
                return new OcrResult(text, "pdfpig", 0.95, text.Length, sw.Elapsed);

            return new OcrResult(
                $"[PDF ESCANEADO — {pages} página(s)]\n" +
                "Este PDF no tiene capa de texto. La rasterización + Tesseract sobre cada " +
                "página está pendiente de integración (requiere PDF-to-image, ej: PDFtoImage " +
                "o poppler). Para el camino open-source se recomienda OCRmyPDF o Poppler + Tesseract.",
                "pdfpig+tesseract",
                0.0, 0, sw.Elapsed);
        }
        finally
        {
            temp?.Dispose();
        }
    }

    private OcrResult ExtractFromImage(Stream input, string fileName, Stopwatch sw)
    {
        using var ms = new MemoryStream();
        input.CopyTo(ms);
        var bytes = ms.ToArray();

        using var pix = Pix.LoadFromMemory(bytes);
        using var engineLock = new EngineLockGuard(_engineLock);
        var engine = GetEngine();
        using var page = engine.Process(pix);
        var text = page.GetText() ?? string.Empty;
        var confidence = page.GetMeanConfidence();
        sw.Stop();

        return new OcrResult(
            text.Trim(),
            "tesseract",
            Math.Round(confidence, 3),
            text.Length,
            sw.Elapsed);
    }

    private static bool IsImage(string ext, string contentType)
    {
        if (contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)) return true;
        return ext is ".png" or ".jpg" or ".jpeg" or ".tiff" or ".tif" or ".bmp";
    }

    public void Dispose() => _engine?.Dispose();

    // Lock helper para mantener TesseractEngine single-threaded en .Process()
    private readonly struct EngineLockGuard : IDisposable
    {
        private readonly object _lock;
        public EngineLockGuard(object l) { _lock = l; Monitor.Enter(_lock); }
        public void Dispose() => Monitor.Exit(_lock);
    }
}
