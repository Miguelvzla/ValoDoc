# ValoDoc — Backlog funcional acordado

## Definición de alcance

ValoDoc será:

- Repositorio documental institucional.
- Motor de capacitación por función laboral.
- Canal formal para proponer cambios documentales.
- Trazabilidad auditada de documentación, aprobaciones, lecturas y cambios.
- Herramienta para visualizar estructura organizacional, perfiles, funciones y procesos.

## Perfiles operativos

| Perfil | Descripción |
|---|---|
| Usuario banco | Todo colaborador del banco. Consulta documentos, procesos y procedimientos; confirma lecturas; usa el asistente; propone cambios sobre texto seleccionado. |
| Procesos | Administra el ABM documental, metadata, versionado, publicación, obsolescencia, flujos de aprobación y solicitudes de cambio. |
| Capital Humano | Administra estructura organizacional, perfiles laborales, funciones, responsabilidades, relación usuario-función y documentación obligatoria por puesto. |
| Auditoría | Consulta procesos, documentos, logs, tiempos de aprobación, evidencias, vencimientos, cambios y hallazgos. No opera el proceso documental. |
| Aprobador | Aprueba, rechaza o solicita aclaraciones sobre documentos y cambios asignados. |
| Admin sistema | Administra configuración técnica, seguridad, integraciones y parámetros de plataforma. |

## Backlog priorizado

| Orden | Tema | Descripción | Impacto |
|---|---|---|---|
| 1 | Separar perfiles de acceso y funciones laborales | Implementado como primer corte: perfiles funcionales editables con objetivo, responsabilidades, tareas, controles, competencias y vigencia. | Cerrado base |
| 2 | RBAC real | Implementado como primer corte: backend bloquea mutaciones sensibles y frontend oculta rutas/acciones por perfil. | Cerrado base |
| 3 | Capital Humano: perfiles y funciones | Ampliar el ABM actual para registrar objetivo del puesto, responsabilidades, tareas, controles, competencias, reporta a, vigencia y documentos obligatorios. | Cerrado base |
| 4 | Macroprocesos estilo diagrama | Vista visual macroproceso > proceso > subproceso, con nodos conectados, edición controlada y navegación a documentos vinculados. | Medio/alto |
| 5 | Solicitudes de cambio sobre texto seleccionado | El usuario selecciona un fragmento de un documento vigente y propone modificación con motivo. No cambia el documento publicado. | Alto |
| 6 | Workflow de solicitud de cambio | Procesos revisa, rechaza, pide aclaración o convierte la solicitud en borrador de nueva versión. | Alto |
| 7 | Auditoría avanzada | Dashboard con tiempos de aprobación, SLA, rechazos, vencimientos, evidencia exportable, trazabilidad y hallazgos. | Medio/alto |
| 8 | Matriz función-documento | Capital Humano y Procesos definen qué documentos son obligatorios por función laboral. | Medio |
| 9 | Modelado de responsabilidades | Vincular función laboral con procesos, controles y responsabilidades. | Medio |
| 10 | Reportes y exportaciones | Exportes para auditoría, cumplimiento, capacitación y estructura organizacional. | Medio |

## Solicitud de cambio documental

Flujo recomendado:

1. Usuario consulta un documento vigente.
2. Selecciona un texto.
3. Escribe propuesta de modificación y motivo.
4. El sistema crea una solicitud vinculada a documento, versión y fragmento.
5. Procesos revisa.
6. Procesos rechaza, pide aclaración o genera borrador de nueva versión.
7. La nueva versión sigue el flujo formal de aprobación.
8. Auditoría puede ver toda la trazabilidad.

## Macroprocesos como diagrama

La vista visual debe permitir:

- Ver macroprocesos, procesos y subprocesos como nodos conectados.
- Crear y editar nodos desde el diagrama.
- Vincular documentos a cada nodo.
- Navegar desde nodo a biblioteca documental filtrada.
- Registrar cambios en auditoría.

## Pantalla de prueba

Se agregó una pantalla de trabajo en `/backlog` con botones por perfil:

- Usuario banco
- Procesos
- Capital Humano
- Auditoría
- Aprobador
- Admin sistema

Esta pantalla sirve para validar alcance, navegación y permisos por perfil.

## RBAC primer corte implementado

Reglas activas:

- Usuario banco: consulta biblioteca, capacitación, asistente y documentos.
- Procesos: administra documentación, versiones, OCR, macroprocesos y envío a revisión.
- Capital Humano: administra estructura organizacional, usuarios, perfiles y funciones.
- Auditoría: consulta logs y tableros de control; no modifica perfiles ni documentación.
- Aprobador: registra decisiones solo si pertenece al área aprobadora o es usuario asignado.
- Admin sistema: acceso operativo transversal.

El frontend oculta accesos y acciones no permitidas, pero el bloqueo fuerte está en el backend.
