namespace ValoDoc.Api.Contracts;

public record CurrentUserDto(
    Guid Id,
    string Nombre,
    string Email,
    string? Area,
    IReadOnlyList<string> Roles);

public record MockLoginRequest(string? Email);

public record MockLoginResponse(string Token, CurrentUserDto User);
