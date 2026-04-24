using System.Diagnostics;
using System.Text;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;

namespace ValoDoc.Infrastructure.Ocr;

/// <summary>
/// OCR híbrido: extrae texto real de PDFs con capa de texto (PdfPig), y delega
/// al stub para imágenes / PDFs escaneados / formatos no soportados. Sirve de
/// puente entre "sin OCR" y el camino open-source con Tesseract/OCRmyPDF/Tika.
/// </summary>
public class PdfPigOcrService : IOcrService
{
    public string EngineName => "pdfpig+stub";

    private readonly StubOcrService _stub = new();

    public async Task<OcrResult> ExtractTextAsync(
        Stream input,
        string fileName,
        string contentType,
        CancellationToken ct = default)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();

        if (ext != ".pdf")
        {
            return await _stub.ExtractTextAsync(input, fileName, contentType, ct);
        }

        var sw = Stopwatch.StartNew();

        // PdfPig requiere que el stream sea seekable; si no, copiamos a MemoryStream.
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
            var sb = new StringBuilder();
            int pageCount = document.NumberOfPages;

            for (int i = 1; i <= pageCount; i++)
            {
                ct.ThrowIfCancellationRequested();
                Page page = document.GetPage(i);
                var pageText = page.Text;
                if (!string.IsNullOrWhiteSpace(pageText))
                {
                    sb.AppendLine($"--- Página {i} ---");
                    sb.AppendLine(pageText);
                    sb.AppendLine();
                }
            }

            var text = sb.ToString();

            if (string.IsNullOrWhiteSpace(text))
            {
                // PDF escaneado sin capa de texto — necesita OCR real (Tesseract/Azure)
                sw.Stop();
                return new OcrResult(
                    $"[PDF SIN CAPA DE TEXTO — {pageCount} página(s)]\n" +
                    "Este PDF parece ser un escaneo. Necesita OCR real (Tesseract o Azure " +
                    "Document Intelligence) para extraer el texto.",
                    "pdfpig",
                    0.0,
                    0,
                    sw.Elapsed);
            }

            sw.Stop();
            return new OcrResult(text, "pdfpig", 0.95, text.Length, sw.Elapsed);
        }
        finally
        {
            temp?.Dispose();
        }
    }
}
