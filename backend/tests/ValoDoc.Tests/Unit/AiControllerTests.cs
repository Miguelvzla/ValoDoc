using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.AspNetCore.Http;
using ValoDoc.Api.Contracts;
using ValoDoc.Api.Controllers;
using ValoDoc.Api.Services;
using ValoDoc.Infrastructure.Data;

namespace ValoDoc.Tests.Unit;

public class AiControllerTests
{
    [Fact]
    public async Task Chat_does_not_call_ai_when_no_document_context_is_found()
    {
        var options = new DbContextOptionsBuilder<ValoDocDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        await using var db = new ValoDocDbContext(options);
        var ai = new SpyAiService();
        var http = new HttpContextAccessor { HttpContext = new DefaultHttpContext() };
        var currentUser = new CurrentUserResolver(db, http);
        var access = new AppAccessService(db, currentUser, http);
        var controller = new AiController(db, ai, new DisabledRagIndexService(), access, NullLogger<AiController>.Instance);

        var result = await controller.Chat(new ChatRequest("¿Cuál es la política de tarjetas?"), CancellationToken.None);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        var dto = Assert.IsType<ChatResponseDto>(ok.Value);

        Assert.False(ai.WasCalled);
        Assert.Empty(dto.Sources);
        Assert.Contains("No encontré documentación suficiente en ValoDoc", dto.Answer);
    }

    private sealed class SpyAiService : IAiService
    {
        public bool IsMock => false;
        public bool WasCalled { get; private set; }

        public Task<ChatAnswer> ChatAsync(string question, IReadOnlyList<AiDocContext> docs, CancellationToken ct)
        {
            WasCalled = true;
            return Task.FromResult(new ChatAnswer("called", []));
        }

        public Task<string> SummarizeAsync(string titulo, string? observaciones, CancellationToken ct) =>
            Task.FromResult(string.Empty);

        public Task<string> GenerateDraftAsync(string tipoDocumento, string objetivo, CancellationToken ct) =>
            Task.FromResult(string.Empty);
    }

    private sealed class DisabledRagIndexService : IRagIndexService
    {
        public bool IsEnabled => false;

        public Task<int> ReindexAsync(CancellationToken ct) => Task.FromResult(0);

        public Task<IReadOnlyList<Guid>> SearchAsync(string question, int limit, CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<Guid>>([]);
    }
}
