using System.Diagnostics;
using System.Text;

namespace ValoDoc.Infrastructure.Ocr;

/// <summary>
/// Stub de OCR para desarrollo: extrae texto de archivos ya textuales (.txt, .md)
/// y devuelve un placeholder descriptivo para el resto. En producción se reemplaza
/// por AzureDocumentIntelligenceOcrService (requiere key Azure) o Tesseract.
/// </summary>
public class StubOcrService : IOcrService
{
    public string EngineName => "stub";

    public async Task<OcrResult> ExtractTextAsync(
        Stream input,
        string fileName,
        string contentType,
        CancellationToken ct = default)
    {
        var sw = Stopwatch.StartNew();
        var ext = Path.GetExtension(fileName).ToLowerInvariant();

        string text;
        double confidence;

        if (ext is ".txt" or ".md" or ".csv" or ".log" || contentType.StartsWith("text/", StringComparison.OrdinalIgnoreCase))
        {
            // Texto directo: leemos hasta 512KB para evitar cargas enormes
            using var reader = new StreamReader(input, Encoding.UTF8, leaveOpen: false);
            var buffer = new char[512 * 1024];
            var read = await reader.ReadBlockAsync(buffer.AsMemory(), ct);
            text = new string(buffer, 0, read);
            confidence = 1.0;
        }
        else if (ext is ".pdf")
        {
            var length = input.CanSeek ? input.Length : -1;
            text = $"[OCR STUB] Archivo PDF detectado ({(length > 0 ? length + " bytes" : "tamaño desconocido")}).\n" +
                   "En producción, Azure Document Intelligence extraería aquí el texto completo,\n" +
                   "tablas estructuradas y campos clave del documento.\n\n" +
                   $"Nombre original: {fileName}";
            confidence = 0.0;
        }
        else if (contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)
                 || ext is ".png" or ".jpg" or ".jpeg" or ".tiff" or ".tif")
        {
            text = $"[OCR STUB] Imagen escaneada detectada ({fileName}).\n" +
                   "En producción, el OCR real extraería aquí el texto reconocido.";
            confidence = 0.0;
        }
        else
        {
            text = $"[OCR STUB] Tipo de archivo no soportado por el stub: {contentType} ({ext}).\n" +
                   "El OCR de producción cubriría Office, Visio y otros formatos.";
            confidence = 0.0;
        }

        sw.Stop();
        return new OcrResult(text, EngineName, confidence, text.Length, sw.Elapsed);
    }
}
