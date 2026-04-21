namespace ValoDoc.Api.Contracts;

public record OcrResponseDto(
    string Text,
    string Engine,
    double Confidence,
    int CharCount,
    long ElapsedMs,
    string DocumentCodigo,
    string Version);
