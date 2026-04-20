# ValoDoc — Design System (MASTER)

**Source of truth global.** Toda página debe respetar esto salvo que exista un override en `design-system/pages/<slug>.md`.

---

## 1. Dirección estética

**"Editorial Institucional"** — inspirado en la precisión del Financial Times, la claridad estructural de Linear y la densidad cómoda de Notion para documentación técnica.

### Principios
- **Autoridad sin ornamento.** Nada decorativo: todo elemento debe justificar su presencia.
- **Densidad cómoda.** Un banco necesita ver mucha info por pantalla sin sentirse abrumado. Usamos tipografía y espaciado deliberado, no cards gigantes.
- **Jerarquía por tipografía y spacing, no por color.** El color se reserva para estado (semáforo) y marca, no para decoración.
- **Un acento cálido, no azul genérico.** Nos diferenciamos del "corporate blue" típico.
- **Dark mode es ciudadano de primera clase**, no una inversión.

### Anti-patterns (PROHIBIDOS)
- Gradientes púrpura sobre blanco ("AI slop").
- Emojis como íconos estructurales.
- Cards redondeadas gigantes con sombras suaves tipo SaaS 2020.
- Azul corporativo genérico (`#3B82F6`, etc.) como primario.
- Tipografías genéricas: Inter, Roboto, Arial, system-ui como display.
- Animaciones decorativas sin propósito causal.

---

## 2. Paleta de color

### Primarias (modo claro)

| Token | Hex | Uso |
|-------|-----|-----|
| `--ink-950` | `#0A0D14` | Texto principal, fondos de nav oscura |
| `--ink-800` | `#1E2533` | Headings secundarios, borders fuertes |
| `--ink-600` | `#4A5468` | Body text secundario |
| `--ink-400` | `#8B95A8` | Text terciario, placeholders |
| `--ink-200` | `#D7DCE4` | Borders suaves, dividers |
| `--ink-100` | `#EDEFF3` | Fondos de hover |
| `--paper` | `#FAF9F5` | Fondo base (off-white cálido — NO blanco puro) |
| `--paper-elevated` | `#FFFFFF` | Cards, panels elevados |

### Acento de marca — VALO corporativo (oficial)

| Token | Hex | Uso |
|-------|-----|-----|
| `--accent-700` | `#CE162E` | **VALO Red** — color oficial del isotipo de VALO |
| `--accent-600` | `#DE2B40` | Hover sobre accent |
| `--accent-500` | `#E84B5E` | Estados activos / dark-mode accent |
| `--accent-100` | `#FCE3E7` | Fondos suaves de marca, pills de nav activa |
| `--brand-gray` | `#727274` | **VALO Gray** — color del wordmark VALO |

> Paleta oficial extraída directamente del logo institucional (ver `frontend/public/valo-logo.jpg` y `docs/brand/Instructivo-uso-logos.pdf`). Respetar el **área de resguardo** del isotipo según el instructivo.

> **Conflicto resuelto:** como el brand red es intenso y podría confundirse con el estado "Pendiente", el semáforo de "Pendiente" usa `#991B1B` (wine más oscuro) para diferenciación.

### Semáforo documental (funcional, NUNCA decorativo)

| Token | Hex | Significado |
|-------|-----|-------------|
| `--status-pending` | `#991B1B` | 🔴 Pendiente (wine — diferenciado del VALO red) |
| `--status-review` | `#D69E2E` | 🟡 En revisión |
| `--status-approved` | `#2F855A` | 🟢 Aprobado |
| `--status-obsolete` | `#718096` | ⚫ Obsoleto |

**Regla:** los estados SIEMPRE incluyen ícono + texto además del color (accesibilidad + daltonismo).

### Dark mode

| Token | Hex |
|-------|-----|
| `--ink-950` | `#F2F3F5` (invertido: text principal) |
| `--paper` | `#0C0E13` (fondo base) |
| `--paper-elevated` | `#161A21` |
| `--accent-700` | `#C94A5E` (desaturado para contraste) |
| `--ink-200` | `#2A2F3A` (borders) |

**Nunca** invertir directamente: re-verificar contrastes WCAG 4.5:1 para texto body, 3:1 para texto grande.

---

## 3. Tipografía

### Stack

| Rol | Fuente | Fallback |
|-----|--------|----------|
| **Display / marca** | `Instrument Serif` (Google Fonts) | Georgia, serif |
| **Body / UI** | `Geist Sans` (Vercel) | -apple-system, BlinkMacSystemFont, sans-serif |
| **Monospace / códigos / metadata** | `JetBrains Mono` | ui-monospace, monospace |

**Por qué:**
- **Instrument Serif:** serif contemporáneo con italic dramático, da momento editorial y gravitas institucional sin parecer viejo.
- **Geist Sans:** sans geométrico-humanista con excelente legibilidad en tablas densas. NO es Inter.
- **JetBrains Mono:** tabular numbers nativos — los códigos de documento, versiones y timestamps NO bailan.

### Escala

| Token | Size / Line-height | Uso |
|-------|---|-----|
| `--text-display` | 48px / 1.1 | Títulos de página hero (Instrument Serif) |
| `--text-h1` | 32px / 1.2 | Títulos de sección (Instrument Serif) |
| `--text-h2` | 24px / 1.3 | Subtítulos (Geist Sans 600) |
| `--text-h3` | 18px / 1.4 | Labels de cards (Geist Sans 600) |
| `--text-body` | 15px / 1.6 | Body default (Geist Sans 400) |
| `--text-sm` | 13px / 1.5 | Metadata, labels (Geist Sans 500) |
| `--text-xs` | 11px / 1.4 | Tags, estados (Geist Sans 600, uppercase, tracking +0.04em) |
| `--text-mono` | 13px / 1.5 | Códigos, IDs, fechas (JetBrains Mono) |

### Reglas
- `font-feature-settings: "tnum"` SIEMPRE en números dentro de tablas y listados.
- Italic de Instrument Serif solo para citas, pull-quotes y el wordmark "*ValoDoc*" (logo).
- Body NUNCA < 15px en desktop, 16px en mobile.
- Line-length 65-75 caracteres en viewer de documentos.

---

## 4. Spacing y layout

### Escala (base 4px, sistema 8-point)

```
--space-1:  4px
--space-2:  8px
--space-3:  12px
--space-4:  16px
--space-5:  20px
--space-6:  24px
--space-8:  32px
--space-10: 40px
--space-12: 48px
--space-16: 64px
```

### Grid
- **App shell:** sidebar 240px (colapsable a 64px) + main area fluida, max-width `1440px` centrado.
- **Gutters:** 24px en tablet, 32px en desktop, 48px en wide.
- **Content viewer:** max-width `760px` centrado cuando es lectura de documento.

### Radii
- `--radius-sm: 4px` — inputs, botones
- `--radius-md: 6px` — cards, panels
- `--radius-lg: 8px` — modales, sheets
- **NO usar** radii mayores a 8px (evitamos el look "soft SaaS").

### Shadows (sutiles, nunca dramáticas)
```
--shadow-sm:   0 1px 2px rgba(10, 13, 20, 0.04);
--shadow-md:   0 2px 8px rgba(10, 13, 20, 0.06), 0 1px 2px rgba(10, 13, 20, 0.04);
--shadow-lg:   0 8px 24px rgba(10, 13, 20, 0.08), 0 2px 4px rgba(10, 13, 20, 0.04);
```
Dark mode: multiplicar alfa x1.5.

---

## 5. Componentes base

### Botón

| Variante | Uso |
|----------|-----|
| `primary` | Acción principal. Fondo `--accent-700`, texto blanco. UNA por pantalla. |
| `secondary` | Acciones secundarias. Border `--ink-200`, texto `--ink-800`. |
| `ghost` | Terciario. Solo texto + hover background `--ink-100`. |
| `danger` | Destructivo. Fondo `--status-pending`. |

- Altura: 36px (default), 44px (large en mobile), 28px (small).
- Padding: 12px 16px (default).
- Estado loading: spinner + texto deshabilitado, NO solo spinner.
- Tap feedback: scale(0.98) 120ms ease-out.

### Input / Form
- Altura 40px mobile, 36px desktop.
- Label VISIBLE encima (nunca solo placeholder).
- Error: texto rojo debajo del field + border `--status-pending`, con `role="alert"`.
- Helper text persistente en campos complejos.

### Status pill (semáforo)
```
[● Aprobado]  →  ícono SVG circular lleno + label + color correspondiente
```
- Siempre ícono + texto, nunca solo color.
- Altura 24px, padding 4px 10px, radius 12px (único caso de radius alto — es un "pill").
- Font: Geist Sans 600, 11px, uppercase.

### Tabla
- Zebra striping SUTIL (`--ink-100` alternado) solo si >10 filas.
- Header sticky con fondo `--paper-elevated`.
- Row hover: `--ink-100`.
- Texto de columna numérica: tabular-nums, alineado a la derecha.
- Filas densas: 40px altura (≥44px en mobile para touch).

### Card
- `--paper-elevated` fondo, border `--ink-200` de 1px, radius `--radius-md`.
- NO sombras por defecto — solo al elevar (modal, dropdown).
- Padding interior `--space-6` (24px).

---

## 6. Motion

- **Duraciones:** 120ms (micro), 200ms (default), 320ms (transiciones de página).
- **Easing:** `cubic-bezier(0.4, 0, 0.2, 1)` (material standard) para enter; `cubic-bezier(0.4, 0, 1, 1)` para exit.
- **Stagger:** 40ms entre items de listas reveladas (máx 8 items antes de caer en fade único).
- **Respeta `prefers-reduced-motion`**: reemplazar transforms por fade corto (80ms).
- **Solo animar `transform` y `opacity`.** Nunca width/height/top/left.

---

## 7. Iconografía

- **Librería única:** Lucide Icons (stroke 1.5px).
- **Tamaños:** 16px (inline), 20px (default UI), 24px (nav), 32px (hero).
- **NUNCA emojis** en la UI estructural. Sí se permiten en comentarios de usuario o chat IA.
- Stroke width CONSISTENTE (1.5px siempre — no mezclar filled + outline en la misma jerarquía).

---

## 8. Accesibilidad (no negociable)

- Contraste WCAG AA: body 4.5:1, text grande 3:1. **Verificar en ambos modos.**
- Focus ring visible SIEMPRE: `outline: 2px solid var(--accent-500); outline-offset: 2px;`.
- Touch targets ≥ 44×44px mobile, ≥ 32×32px desktop con padding.
- Tab order = orden visual.
- Estados NO se expresan solo por color (icono + texto siempre acompañan).
- `prefers-reduced-motion` respetado.
- Forms: label con `for`, error anunciado con `aria-live="polite"`.

---

## 9. Voz y tono (microcopy)

- **Formal pero directo.** Rioplatense neutral de banca (no "tuteo", sí "usted" en mensajes del sistema).
  - ✅ "El documento fue enviado a revisión."
  - ❌ "¡Listo! Ya está en revisión 🎉"
- **Errores:** decir qué pasó + cómo resolverlo.
  - ✅ "El archivo supera los 50 MB. Comprimilo o fraccionalo antes de cargarlo."
  - ❌ "Invalid input."
- **Nunca** usar el nombre "ValoDoc" como verbo ni en tono casual.

---

## 10. Imports CSS iniciales

```css
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap');
@import url('https://fonts.cdnfonts.com/css/geist-sans');
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap');
```

(Geist Sans también disponible vía `npm install geist`.)

---

## 11. Override pattern

Para desviaciones específicas de página, crear `design-system/pages/<slug>.md` con el mismo schema. Ejemplo de páginas que probablemente necesitarán override:
- `login.md` — hero más editorial, tipografía display más prominente
- `viewer.md` — foco absoluto en el documento, chrome minimalista
- `dashboard.md` — tablero con charts, ajustes de densidad

---

_Última actualización: 2026-04-20. Mantener este archivo sincronizado con cambios reales de tokens._
