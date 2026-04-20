namespace ValoDoc.Api.Contracts;

public record ChatRequest(string Question);

public record ChatResponseDto(
    string Answer,
    IReadOnlyList<CitationDto> Sources,
    bool IsMock);

public record CitationDto(Guid Id, string Codigo, string Titulo);

public record SummarizeResponseDto(string Summary, bool IsMock);

public record GenerateDraftRequest(string Tipo, string Objetivo);

public record GenerateDraftResponseDto(string Draft, bool IsMock);
