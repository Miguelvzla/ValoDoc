"""Genera test-data/Guia-de-Prueba-ValoDoc.docx con el plan completo de QA."""
import sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

from docx import Document
from docx.shared import Pt, RGBColor, Cm, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

doc = Document()

# ===== Estilos globales =====
styles = doc.styles
normal = styles["Normal"]
normal.font.name = "Calibri"
normal.font.size = Pt(11)

def set_cell_bg(cell, hex_color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)

def h1(text):
    p = doc.add_heading(text, level=1)
    for run in p.runs:
        run.font.color.rgb = RGBColor(0xCE, 0x16, 0x2E)  # VALO red
    return p

def h2(text):
    p = doc.add_heading(text, level=2)
    for run in p.runs:
        run.font.color.rgb = RGBColor(0x1E, 0x25, 0x33)
    return p

def h3(text):
    p = doc.add_heading(text, level=3)
    return p

def body(text):
    return doc.add_paragraph(text)

def mono(text):
    p = doc.add_paragraph()
    r = p.add_run(text)
    r.font.name = "Consolas"
    r.font.size = Pt(9)
    return p

def test_case(tc_id, nombre, pre, datos, pasos, esperado):
    table = doc.add_table(rows=1, cols=1)
    table.style = "Table Grid"
    cell = table.rows[0].cells[0]
    set_cell_bg(cell, "FCE3E7")
    p = cell.paragraphs[0]
    r = p.add_run(f"{tc_id} · {nombre}")
    r.bold = True
    r.font.size = Pt(12)

    if pre:
        p = doc.add_paragraph()
        p.add_run("Pre-condición: ").bold = True
        p.add_run(pre)
    if datos:
        p = doc.add_paragraph()
        p.add_run("Datos de entrada: ").bold = True
        p.add_run(datos)

    p = doc.add_paragraph()
    p.add_run("Pasos:").bold = True
    for i, paso in enumerate(pasos, 1):
        doc.add_paragraph(paso, style="List Number")

    p = doc.add_paragraph()
    p.add_run("Resultado esperado: ").bold = True
    p.add_run(esperado)

    # Fila de checkbox manual
    check = doc.add_table(rows=1, cols=3)
    check.style = "Table Grid"
    hdr = check.rows[0].cells
    hdr[0].text = "OK"
    hdr[1].text = "Falla"
    hdr[2].text = "Observaciones"
    for c in hdr:
        for p in c.paragraphs:
            for r in p.runs:
                r.bold = True
    check.columns[0].width = Cm(1.5)
    check.columns[1].width = Cm(1.5)
    check.columns[2].width = Cm(13)
    doc.add_paragraph()  # spacer

# ===== Portada =====
title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = title.add_run("ValoDoc")
r.font.size = Pt(36)
r.font.bold = True
r.font.color.rgb = RGBColor(0xCE, 0x16, 0x2E)

sub = doc.add_paragraph()
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = sub.add_run("Guía de pruebas funcionales")
r.font.size = Pt(18)
r.font.color.rgb = RGBColor(0x72, 0x72, 0x74)

meta = doc.add_paragraph()
meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
meta.add_run("Versión 1.0 · 21 de abril de 2026\n").italic = True
meta.add_run("Sistema Integral de Gestión Documental — Banco VALO").italic = True

doc.add_paragraph()
intro = doc.add_paragraph()
intro.add_run(
    "Este documento recorre todas las funcionalidades del sistema ValoDoc. "
    "Seguí cada caso de prueba en orden y marcá los resultados en las celdas de la derecha. "
    "Los archivos de prueba están en la carpeta "
)
r = intro.add_run("test-data/")
r.font.name = "Consolas"
intro.add_run(" del repositorio.")

doc.add_page_break()

# ===== 0. Pre-requisitos =====
h1("0. Pre-requisitos del entorno")

body("Antes de empezar, verificá que los 4 servicios estén corriendo. Abrí una terminal y probá:")

mono("""# 1. Docker (Keycloak + MinIO + Seq)
docker ps --format "table {{.Names}}\\t{{.Status}}" | grep valodoc

# Deberías ver 3 containers "Up":
#   valodoc-keycloak
#   valodoc-minio
#   valodoc-seq

# Si alguno falta:
cd infra && docker compose up -d

# 2. SQL Server Express
sc query MSSQL$SQLEXPRESS | findstr STATE
# → STATE : 4  RUNNING

# 3. Backend
curl -s -o nul -w "%{http_code}" http://localhost:5237/api/documentos
# → 200

# 4. Frontend
curl -s -o nul -w "%{http_code}" http://localhost:5173/
# → 200""")

body("URLs de consolas:")
mono("""Frontend       http://localhost:5173
Swagger API    http://localhost:5237/swagger
Keycloak       http://localhost:8081   (admin / admin)
MinIO console  http://localhost:9011   (valodoc / valodoc-dev-secret)
Seq logs       http://localhost:5341""")

body("Usuarios de prueba (password valo123 para todos):")
tabla_users = doc.add_table(rows=5, cols=3)
tabla_users.style = "Light Grid Accent 1"
hdr = tabla_users.rows[0].cells
hdr[0].text = "Usuario"; hdr[1].text = "Rol(es)"; hdr[2].text = "Lo usamos para"
data_users = [
    ("miguel.ruggeri", "Administrador + Autor", "Tests de admin, upload, capacitación"),
    ("j.alvarez",      "Aprobador + Autor",     "Ver inbox de aprobaciones"),
    ("m.fernandez",    "Autor + Aprobador",     "Multi-usuario"),
    ("c.romero",       "Autor",                 "Usuario sin rol admin"),
]
for i, (u, r, t) in enumerate(data_users, 1):
    tabla_users.rows[i].cells[0].text = u
    tabla_users.rows[i].cells[1].text = r
    tabla_users.rows[i].cells[2].text = t

doc.add_page_break()

# ===== 1. Login =====
h1("1. Autenticación (Keycloak real)")

test_case(
    "TC-01", "Login con credenciales válidas",
    "Frontend cargado. Sesión previa limpia (borrar localStorage si hace falta).",
    "Usuario: miguel.ruggeri · Password: valo123",
    [
        "Abrir http://localhost:5173 — redirige automáticamente a /login",
        "Click en el botón \"Ingresar con cuenta VALO\"",
        "Te redirige a la pantalla de Keycloak (fondo gris claro)",
        "Ingresar username: miguel.ruggeri",
        "Ingresar password: valo123",
        "Click en \"Sign In\"",
    ],
    "Keycloak valida, redirige a /auth/callback (flash de loading) y te deja en el Dashboard (/). "
    "En el sidebar abajo aparece tu nombre \"Miguel Ruggeri\" con rol \"Administrador\"."
)

test_case(
    "TC-02", "Login con password incorrecto",
    "Sesión previa limpia.",
    "Usuario: miguel.ruggeri · Password: INCORRECTO",
    [
        "Abrir http://localhost:5173",
        "Click en \"Ingresar con cuenta VALO\"",
        "Ingresar username: miguel.ruggeri",
        "Ingresar password: cualquier_cosa_mal",
        "Click en \"Sign In\"",
    ],
    "Keycloak muestra error \"Invalid username or password\". No te deja pasar."
)

test_case(
    "TC-03", "Logout cierra sesión SSO",
    "Sesión activa con miguel.ruggeri.",
    "—",
    [
        "En el sidebar (abajo izquierda), hover sobre el bloque con tu nombre",
        "Click en el ícono de logout (puerta con flecha, a la derecha del bloque)",
    ],
    "Keycloak cierra sesión SSO y te devuelve a /login. Si hacés click de nuevo en Ingresar, "
    "te pide usuario y password otra vez (no hay sesión silent)."
)

doc.add_page_break()

# ===== 2. Dashboard =====
h1("2. Dashboard (tablero)")

test_case(
    "TC-04", "KPIs del dashboard se cargan desde la DB",
    "Sesión activa (miguel.ruggeri).",
    "Datos del seed: 6 documentos (3 aprobados, 1 en revisión, 1 pendiente, 1 obsoleto).",
    [
        "Entrar a / (home) desde el sidebar \"Tablero\"",
        "Observar los 4 KPIs arriba: Vigentes, En revisión, Por vencer 30d, Cumplimiento",
    ],
    "Los números reflejan el estado real de la DB (no están hardcodeados). Cumplimiento = vigentes/total."
)

test_case(
    "TC-05", "Saludo personalizado en el hero",
    "Sesión activa.",
    "—",
    [
        "Observar el hero del dashboard",
    ],
    "Muestra \"Buen día, Miguel.\" seguido de \"Hoy tenés N documentos esperando tu revisión.\" "
    "N coincide con lo que tenés en /bandeja."
)

test_case(
    "TC-06", "Panel \"Modificados recientemente\" navega al detalle",
    "Sesión activa.",
    "—",
    [
        "En el dashboard, scrollear a la sección \"Modificados recientemente\"",
        "Click en cualquier fila (no solo en el código)",
    ],
    "Navega a /documentos/{id} con el detalle del doc."
)

test_case(
    "TC-07", "Panel \"Tu bandeja\" muestra pendientes reales",
    "Sesión activa con miguel.ruggeri (área Tecnología).",
    "El seed tiene PRO-TEC-DEMO enviado a revisión con Tecnología como aprobadora.",
    [
        "En el dashboard, observar el panel derecho \"Tu bandeja\"",
        "Click en \"N pendientes\" (link) o en cualquier card",
    ],
    "El link lleva a /bandeja. Las cards llevan al detalle del documento."
)

doc.add_page_break()

# ===== 3. Biblioteca =====
h1("3. Biblioteca de documentos")

test_case(
    "TC-08", "Listado con 6 documentos del seed",
    "—",
    "—",
    [
        "Sidebar → \"Documentos\"",
    ],
    "Se muestran 6 filas: PRO-CRED-001, POL-COMP-014, NOR-OP-102, MAN-TEC-045, INS-RH-029, DIA-OP-007 "
    "(más PRO-TEC-DEMO si lo creaste en pruebas anteriores). Cada fila tiene ícono por tipo, pill de estado, versión, vigencia."
)

test_case(
    "TC-09", "Filtro por estado (tabs)",
    "En /documentos.",
    "—",
    [
        "Click en tab \"Vigente\"",
        "Click en tab \"Obsoleto\"",
        "Click en tab \"Todos\" para volver",
    ],
    "Cada tab filtra la tabla en tiempo real. El número al lado de cada tab refleja el count real."
)

test_case(
    "TC-10", "Búsqueda Full-Text (SQL Server FTS)",
    "—",
    "—",
    [
        "En el buscador de /documentos, escribir: otorgamiento",
        "Esperar ~300ms (debounce)",
        "Luego escribir: bancario",
        "Luego: cuenta",
        "Luego: politica (sin acento)",
    ],
    "Con \"otorgamiento\" → encuentra PRO-CRED-001 (Otorgamiento de préstamos). "
    "Con \"bancario\" → MAN-TEC-045 (Manual del core bancario). "
    "Con \"cuenta\" → NOR-OP-102 (apertura de cuentas). "
    "FTS hace stemming del español."
)

test_case(
    "TC-11", "Link al detalle desde la tabla",
    "—",
    "—",
    [
        "Click en cualquier fila (no solo en el texto del código)",
    ],
    "Navega a /documentos/{id}."
)

doc.add_page_break()

# ===== 4. Nuevo documento =====
h1("4. Nuevo documento (wizard de carga)")

test_case(
    "TC-12", "Wizard paso 1 — Elegir método y subir archivo",
    "—",
    "Archivo: test-data/manual-operativo-credito.pdf",
    [
        "En /documentos, click en \"Nuevo documento\" (botón rojo arriba derecha)",
        "Se abre /documentos/nuevo — Paso 1 de 3",
        "Click en la card \"Subir archivo existente\"",
        "Arrastrar el PDF desde el explorador de archivos hacia la zona punteada (o click para seleccionarlo)",
        "Verificar que aparece la card con el nombre del archivo y su tamaño",
        "Click en \"Continuar\"",
    ],
    "Va a Paso 2 (Metadata). Si intentás Continuar sin método + archivo, el botón queda deshabilitado."
)

test_case(
    "TC-13", "Wizard paso 2 — Metadata completa",
    "Venís del paso 1 con archivo cargado.",
    "Datos de prueba listados en el paso.",
    [
        "Tipo: Procedimiento",
        "Código: PRO-QA-001 (auto-uppercase)",
        "Título: Documento de prueba QA",
        "Área: Tecnología",
        "Owner: Miguel Ruggeri",
        "Macroproceso: Tecnología → Proceso: Core Bancario → Subproceso: Operación diaria",
        "Fecha vigencia: hoy",
        "Próxima revisión: dentro de 12 meses",
        "Marcar como Confidencial (checkbox)",
        "Click en \"Continuar\"",
    ],
    "Va a Paso 3 (Aprobación). Los selects de proceso/subproceso se deshabilitan hasta elegir el padre."
)

test_case(
    "TC-14", "Wizard paso 3 — Flujo y envío",
    "Venís del paso 2 con metadata completa.",
    "—",
    [
        "En \"Tipo de flujo\", verificar que \"Flujo institucional estándar\" está seleccionado por default (Legales+Cumplimiento+Auditoría)",
        "Cambiar a \"Flujo personalizado\"",
        "Tildar también \"Tecnología\" en la lista de áreas",
        "Verificar que el contador muestra \"4 seleccionadas\"",
        "Revisar la card oscura \"Resumen previo al envío\" — todos los datos deberían coincidir",
        "Click en \"Crear y enviar a revisión\"",
    ],
    "Loading breve. Te redirige a /documentos/{id} del doc recién creado con estado \"En revisión\". "
    "En /documentos aparece la nueva fila con código PRO-QA-001. En Seq (http://localhost:5341) "
    "aparece el POST /api/documentos + POST /versions + POST /submit."
)

doc.add_page_break()

# ===== 5. Detalle de documento =====
h1("5. Detalle de documento (5 tabs)")

test_case(
    "TC-15", "Tab Contenido — Preview inline del PDF",
    "PRO-QA-001 creado en TC-14.",
    "—",
    [
        "Entrar al detalle del PRO-QA-001",
        "Verificar tab \"Contenido\" (primero a la izquierda)",
        "Observar arriba la card \"FilePreview\"",
    ],
    "Se embebe el PDF adentro de la página usando el viewer nativo del browser. Podés scrollear, "
    "usar controles de zoom del browser, y tiene una toolbar flotante arriba-derecha con \"abrir en pestaña\" y \"descargar\"."
)

test_case(
    "TC-16", "Tab Aprobaciones — Flujo multi-área",
    "PRO-QA-001 en estado Review.",
    "—",
    [
        "Click en tab \"Aprobaciones\"",
    ],
    "Se muestran las 4 áreas aprobadoras seleccionadas en el wizard, todas con estado \"Pendiente\", "
    "cada una con el ícono de reloj ámbar. El badge en el tab muestra \"4\"."
)

test_case(
    "TC-17", "Tab Versiones — Timeline con versión vigente",
    "—",
    "—",
    [
        "Click en tab \"Versiones\"",
    ],
    "Se ve el timeline con la versión 1.0 marcada como \"Vigente\" (dot rojo). Incluye el comentario "
    "\"Primera carga\" del upload y un botón \"Descargar\" a la derecha."
)

test_case(
    "TC-18", "Tab Vínculos — Asignar roles obligatorios",
    "—",
    "—",
    [
        "Click en tab \"Vínculos\"",
        "Click en \"Editar\" en la card de Roles",
        "En el modal, tildar \"Administrador de sistemas\" y \"Analista de riesgo\"",
        "Click en \"Guardar vínculos\"",
    ],
    "Los 2 roles aparecen listados con pill \"Obligatorio\". Desde ese momento, miguel.ruggeri y otros "
    "usuarios con esos roles van a ver este doc en su plan de capacitación (/capacitacion)."
)

test_case(
    "TC-19", "Tab Auditoría — Bitácora append-only",
    "—",
    "—",
    [
        "Click en tab \"Auditoría\"",
    ],
    "Tabla con eventos ordenados por fecha descendente: creación del doc, upload de versión, envío a revisión, "
    "etc. Cada fila: fecha, usuario, acción, detalle."
)

doc.add_page_break()

# ===== 6. Bandeja de aprobaciones =====
h1("6. Bandeja — aprobar inline con otro usuario")

body("Para este test necesitás cerrar sesión y loguearte con otro usuario que esté en Legales o "
     "Cumplimiento. En el seed hay j.alvarez (Cumplimiento) que fue configurado como aprobador.")

test_case(
    "TC-20", "Cambiar a usuario aprobador",
    "—",
    "Usuario: j.alvarez · Password: valo123",
    [
        "Logout desde el sidebar",
        "En /login, click en \"Ingresar con cuenta VALO\"",
        "Ingresar j.alvarez / valo123",
    ],
    "Entrás como Julieta Álvarez. El sidebar muestra su nombre y el rol \"Analista de cumplimiento\"."
)

test_case(
    "TC-21", "Aprobación inline con un clic",
    "Sesión con j.alvarez.",
    "—",
    [
        "Click en \"Bandeja\" en el sidebar",
        "Buscar el PRO-QA-001 en la lista",
        "Click en el botón verde \"Aprobar\"",
    ],
    "Loading breve. El documento desaparece de la bandeja. En /documentos → detalle de PRO-QA-001 → "
    "tab Aprobaciones, la fila de Cumplimiento aparece con estado \"aprobado\" y la fecha actual."
)

test_case(
    "TC-22", "Rechazo con comentario obligatorio",
    "Sesión con j.alvarez o volver con otro aprobador pendiente.",
    "—",
    [
        "En la bandeja, click en \"Rechazar\" en algún doc pendiente",
        "Aparece un textarea — intentar hacer clic en \"Confirmar rechazo\" sin escribir",
        "Verificar que el botón está deshabilitado",
        "Escribir: \"Falta actualizar la referencia a la circular BCRA A-7900\"",
        "Click en \"Confirmar rechazo\"",
    ],
    "El documento desaparece de la bandeja. En su detalle, la aprobación queda con estado \"rechazado\" "
    "y el comentario visible como cita. El estado del doc vuelve a Draft."
)

doc.add_page_break()

# ===== 7. Notificaciones =====
h1("7. Notificaciones y campanita")

test_case(
    "TC-23", "Campanita muestra el unread count",
    "Al aprobar/rechazar en TC-21/TC-22 se dispararon notifs para el owner del doc.",
    "—",
    [
        "Logout de j.alvarez",
        "Login como miguel.ruggeri",
        "Observar la campanita en el TopBar (arriba a la derecha)",
    ],
    "La campanita muestra un badge rojo con un número (las notifs que generaron las aprobaciones)."
)

test_case(
    "TC-24", "Dropdown de notificaciones",
    "—",
    "—",
    [
        "Click en la campanita",
        "Observar el dropdown con las notificaciones recientes",
        "Click en \"Marcar todas\"",
        "Cerrar el dropdown",
        "Re-abrirlo",
    ],
    "Las notifs tienen ícono por tipo (check verde = aprobación, X roja = rechazo). Al marcar todas, "
    "el badge de la campanita desaparece (0 unread). Persiste en refresh de la página."
)

doc.add_page_break()

# ===== 8. Capacitación =====
h1("8. Capacitación — plan personal + dashboard")

test_case(
    "TC-25", "Mi plan muestra docs asignados a mis roles",
    "Sesión con miguel.ruggeri (rol Administrador de sistemas).",
    "—",
    [
        "Sidebar → \"Capacitación\"",
        "Tab \"Mi plan\" (seleccionado por default)",
    ],
    "Se muestran dos cards al menos: INS-RH-029 (onboarding, obligatorio para todos los roles) y "
    "MAN-TEC-045 (manual del core, específico de Administrador de sistemas). "
    "Cada card tiene el estado (Pendiente/Leído/Desactualizado)."
)

test_case(
    "TC-26", "Marcar como leído actualiza el cumplimiento",
    "En /capacitacion.",
    "—",
    [
        "Click en \"Marcar como leído\" en el doc INS-RH-029",
        "Esperar el loading",
    ],
    "La card pasa a estado verde \"Leído\". El KPI \"Cumplimiento\" en la misma página aumenta. "
    "El panel \"Summary\" de arriba actualiza los números."
)

test_case(
    "TC-27", "Dashboard de cumplimiento institucional",
    "—",
    "—",
    [
        "En /capacitacion, click en el tab \"Cumplimiento institucional\"",
    ],
    "Se muestran KPIs globales + tabla por área (ordenada por cumplimiento asc) + tabla por usuario "
    "con barras semafóricas (rojo <50%, ámbar <80%, verde ≥80%)."
)

doc.add_page_break()

# ===== 9. Asistente IA =====
h1("9. Asistente IA (modo mock)")

body("Para este test no hace falta API key de Claude. El backend responde en modo mock "
     "(detecta que Anthropic:ApiKey está vacío), pero el pipeline de búsqueda de documentos "
     "funciona igual.")

test_case(
    "TC-28", "Chat con keywords encuentra documentos relevantes",
    "—",
    "Pregunta: ¿Qué procedimiento aplica para abrir una cuenta?",
    [
        "Sidebar → \"Asistente IA\" (ícono Sparkles)",
        "Click en una de las sugerencias O escribir la pregunta manual",
        "Enviar",
    ],
    "Se muestra el mensaje del usuario (burbuja oscura) y, tras un loader animado, la respuesta "
    "del asistente (burbuja clara). Incluye banner \"Respuesta mock\" y la lista de fuentes "
    "consultadas (pills clickeables que llevan al detalle del doc). Al menos debería mostrar NOR-OP-102."
)

test_case(
    "TC-29", "Fuentes citadas son links al detalle",
    "Venís del TC-28.",
    "—",
    [
        "Click en una de las pills de fuentes",
    ],
    "Navega a /documentos/{id} de la fuente."
)

doc.add_page_break()

# ===== 10. Organigrama =====
h1("10. Organigrama")

test_case(
    "TC-30", "Árbol jerárquico de áreas y roles",
    "—",
    "—",
    [
        "Sidebar → \"Organigrama\"",
        "Click en el chevron de cualquier área para expandirla",
        "Click en el chevron de \"Roles transversales\"",
    ],
    "Se ve el árbol plegable. Íconos: edificio azul = área, medalla = rol, grupo de personas = categoría "
    "transversal. Cada rol muestra a la derecha cuántos usuarios tiene asignados."
)

doc.add_page_break()

# ===== 11. Admin =====
h1("11. Administración (5 CRUDs)")

test_case(
    "TC-31", "Overview con KPIs y alertas",
    "—",
    "—",
    [
        "Sidebar → \"Administración\"",
    ],
    "4 KPIs arriba (Usuarios, Roles, Áreas, Docs vigentes). Si hay usuarios sin rol, aparece una "
    "alerta ámbar arriba. 4 nav cards hacia cada CRUD + link a organigrama."
)

test_case(
    "TC-32", "CRUD de áreas",
    "—",
    "—",
    [
        "/admin → \"Áreas institucionales\"",
        "Click en \"Nueva área\" (botón arriba derecha)",
        "Nombre: \"Marketing Digital\"",
        "Guardar",
        "Buscar la fila recién creada en la tabla",
        "Click en el ícono lápiz para editar",
        "Cambiar a \"Marketing Corporativo\"",
        "Guardar",
        "Click en el ícono de tacho para eliminar",
        "Confirmar",
    ],
    "Crear/editar/eliminar funcionan. No te deja eliminar áreas con usuarios o docs asociados "
    "(el botón queda gris)."
)

test_case(
    "TC-33", "CRUD de roles",
    "—",
    "—",
    [
        "/admin/roles",
        "Click \"Nuevo rol\"",
        "Nombre: \"Analista financiero\"",
        "Descripción: \"Análisis de balances y proyecciones\"",
        "Área asociada: Finanzas",
        "Crear rol",
    ],
    "Aparece en la tabla con 0 usuarios y 0 docs. Editar y eliminar también funcionan."
)

test_case(
    "TC-34", "Asignación de roles a usuarios",
    "—",
    "—",
    [
        "/admin/usuarios",
        "Buscar m.fernandez en el buscador",
        "Click en el ícono lápiz de su fila",
        "En el modal, tildar \"Analista financiero\" (el que creaste en TC-33)",
        "Guardar",
    ],
    "Al cerrar el modal, la fila muestra el nuevo rol como pill azul. "
    "Si m.fernandez se loguea ahora, verá los docs de ese rol en su /capacitacion."
)

test_case(
    "TC-35", "Árbol editable de procesos",
    "—",
    "—",
    [
        "/admin/procesos (o sidebar \"Procesos\")",
        "Click \"Nuevo macroproceso\" → \"Inversiones\" → Enter",
        "Hover sobre \"Inversiones\" — aparecen 3 íconos: +, lápiz, tacho",
        "Click en \"+\" → escribir \"Fondos comunes\" → Enter",
        "Hover sobre \"Fondos comunes\" → click \"+\" → \"Suscripción\" → Enter",
        "Expandir los padres para ver la jerarquía",
    ],
    "Se crea la jerarquía. No deja eliminar un padre si tiene hijos (message 409)."
)

doc.add_page_break()

# ===== 12. OCR real =====
h1("12. OCR real (Tesseract + PdfPig)")

test_case(
    "TC-36", "OCR de imagen con Tesseract",
    "—",
    "Archivo: test-data/comprobante-prestamo.png",
    [
        "En el detalle de CUALQUIER doc (ej PRO-TEC-DEMO), subir nueva versión:",
        "... o abrir Swagger (http://localhost:5237/swagger)",
        "Buscar POST /api/documentos/{documentId}/versions",
        "\"Try it out\" → cargar el PNG, version=1.5-test, comentario=OCR",
        "Ejecutar → anotar el versionId de la respuesta",
        "Buscar POST /api/ai/ocr/{documentId}/versions/{versionId}",
        "Ejecutar con los GUIDs",
    ],
    "Response 200 con: engine=\"tesseract\", confidence≥0.80, text contiene palabras como "
    "\"BANCO VALO\", \"COMPROBANTE\", \"PRESTAMO PERSONAL\", \"Juan Perez\". "
    "Confianza ~0.93 es normal para imágenes limpias."
)

test_case(
    "TC-37", "OCR de PDF con texto (PdfPig)",
    "—",
    "Archivo: test-data/manual-operativo-credito.pdf",
    [
        "Mismo flujo que TC-36 pero subiendo el PDF",
        "Llamar al endpoint POST /api/ai/ocr",
    ],
    "Response 200 con: engine=\"pdfpig\", confidence≈0.95, text contiene el contenido completo "
    "del PDF organizado por páginas (\"--- Página 1 ---\", secciones 1-5)."
)

doc.add_page_break()

# ===== 13. Observabilidad =====
h1("13. Observabilidad (Seq)")

test_case(
    "TC-38", "Logs estructurados en Seq",
    "Después de haber hecho varios requests en los tests anteriores.",
    "—",
    [
        "Abrir http://localhost:5341 en una pestaña nueva",
        "Observar el feed de eventos",
        "En el buscador de Seq escribir: RequestPath like '/api/documentos%'",
        "Probar otro filtro: Elapsed > 500",
    ],
    "Seq muestra cada request con método + path + status + tiempo + RequestHost + UserEmail "
    "(extraído del JWT). Los filtros funcionan en tiempo real."
)

doc.add_page_break()

# ===== 14. Infra =====
h1("14. Verificación de infraestructura")

test_case(
    "TC-39", "Archivos suben a MinIO con versionado",
    "Haber subido al menos un archivo en tests anteriores.",
    "—",
    [
        "Abrir http://localhost:9011",
        "Login: valodoc / valodoc-dev-secret",
        "En el menú izquierdo → \"Object Browser\" → bucket \"valodoc-documents\"",
        "Click en \"documents/\"",
        "Navegar hasta un archivo que hayas subido",
        "Abrirlo y click en tab \"Versions\"",
    ],
    "Cada archivo está guardado con key documents/{docId}/{guid}.{ext}. "
    "La tab Versions muestra el historial inmutable (cada upload crea una nueva VersionId)."
)

test_case(
    "TC-40", "Datos reales en SQL Server",
    "—",
    "—",
    [
        "Abrir SQL Server Management Studio (SSMS) o Azure Data Studio",
        "Conectar a: localhost\\SQLEXPRESS, Windows Authentication",
        "Expandir DB \"ValoDoc\"",
        "Ejecutar: SELECT Codigo, Titulo, Estado FROM Documents",
        "Ejecutar: SELECT COUNT(*) FROM DocumentVersions",
        "Ejecutar: SELECT * FROM sys.fulltext_indexes",
    ],
    "Los documentos están en la tabla con sus estados actualizados. Las versiones reflejan los "
    "uploads. El índice FTS está creado sobre la tabla Documents."
)

doc.add_page_break()

# ===== Cierre =====
h1("Resumen")
body("Si todos los casos pasaron, ValoDoc está funcionando end-to-end con:")
body("• Autenticación real vía Keycloak (OIDC + PKCE)\n"
     "• Storage S3-compatible con versionado (MinIO)\n"
     "• Base de datos relacional con FTS (SQL Server)\n"
     "• OCR real (Tesseract para imágenes, PdfPig para PDFs)\n"
     "• Workflow multi-área con notificaciones en tiempo real\n"
     "• Capacitación automática por rol\n"
     "• Asistente IA con RAG (modo mock por ahora)\n"
     "• Observabilidad estructurada (Seq)\n"
     "• 5 CRUDs de administración completos")

body("\nLo único pendiente para producción real:")
body("• Reemplazar MinIO por Azure Blob con Immutable Policies (1 cambio de config)\n"
     "• Reemplazar Tesseract por Azure Document Intelligence (1 clase nueva)\n"
     "• Firma digital calificada en aprobaciones (decisión de vendor)\n"
     "• CI/CD pipeline (yml + GitHub remote)\n"
     "• Despliegue a infraestructura del banco")

out_path = r"C:\Users\Usuario\Desktop\Repo\ValoDocs\test-data\Guia-de-Prueba-ValoDoc.docx"
doc.save(out_path)
size_kb = os.path.getsize(out_path) / 1024
print(f"Generado: {out_path} ({size_kb:.1f} KB)")
