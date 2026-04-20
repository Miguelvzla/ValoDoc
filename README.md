# ValoDoc

Plataforma integral de gestión documental, procesos y conocimiento organizacional para entornos bancarios regulados.

## Stack

- **Backend:** .NET 8 (ASP.NET Core Web API) + EF Core
- **Base de datos:** SQL Server 2022+
- **Frontend:** React + Vite + TypeScript
- **Auth:** Keycloak (OIDC)
- **Storage:** Azure Blob Storage con Immutable Policies (o MinIO on-prem)
- **OCR:** Azure Document Intelligence
- **IA:** Claude API (Anthropic)
- **Observabilidad:** Serilog + Seq

## Estructura

```
ValoDocs/
├── backend/           .NET 8 solution
├── frontend/          Vite + React + TS
├── design-system/     Master + page overrides (design tokens, guidelines)
├── docs/              Documentación funcional, ADRs
│   └── adr/           Architecture Decision Records
└── aFuncional/        Documentos funcionales originales
```

## Setup rápido

Ver `docs/setup.md`.

## Estado

En desarrollo inicial — Fase 1 (MVP): carga, buscador, versionado, viewer, workflow básico.
