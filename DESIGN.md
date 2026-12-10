# MesaPyme · Sistema de diseño
> Sala de control sobre blanco · tema claro

Basado en la referencia de estilo "Synthesia" (lienzo blanco, neutros grafito-violeta con matiz frío y un único acento índigo). Los tokens viven como variables CSS en `app/globals.css` (`:root`). No escribas hex, px ni fuentes sueltas: usa las variables.

## Colores

| Token | Valor | Uso |
|---|---|---|
| `--color-midnight-indigo` | `#0d0f2c` | Títulos, texto fuerte, paneles oscuros |
| `--color-deep-indigo` | `#1f235b` | Texto de insignias sobre tinte claro |
| `--color-graphite-violet` | `#333b52` | Texto de cuerpo (nunca `#000`) |
| `--color-slate-gray` | `#656c86` | Texto secundario, navegación inactiva |
| `--color-mist` | `#969bb5` | Placeholder, iconos terciarios |
| `--color-hairline` | `#d1d6e5` | Bordes de campos y botón secundario |
| `--color-cloud` | `#e6eaf4` | Bordes de tarjetas, divisores |
| `--color-paper` | `#f5f8ff` | Tinte de sección, barra lateral, cabecera de tabla |
| `--color-pure-white` | `#ffffff` | Lienzo y tarjetas |
| `--color-indigo-core` | `#3e57da` | **Único acento saturado**: botón principal, activo, iconos clave |
| `--color-indigo-glow` | `#8098f9` | Acento sobre fondo oscuro, prioridad media |
| `--color-lavender-mist` | `#c6d7fe` | Tinte de insignia "Nueva", selección |
| `--gradient-indigo-core` | `#8098f9 → #3e57da → #2c43b8` | Solo hover del botón principal |
| `--gradient-indigo-glow` | `#e3ebff → #c6d7fe → #8098f9` | Solo decorativo (texto destacado, divisores) |

Estados (fondo pálido + texto profundo, sin borde):

| Estado | Fondo | Texto |
|---|---|---|
| Nueva | `--color-lavender-mist` | `--color-deep-indigo` |
| Asignada | `--color-aqua-tint` `#d6fbff` | `--color-abyss` `#09202a` |
| En atención | `--color-buttercream` `#fffadb` | `--color-saffron` `#42230a` |
| Resuelta | `--color-mint-tint` `#ebf6df` | `--color-forest` `#1a280b` |
| Cerrada / neutro | `--color-cloud` | `--color-graphite-violet` |
| Error / Crítica | `--color-blush` `#ffe7e0` | `--color-ember` `#470800` |

## Tipografía

- Familia: Basiersquare en la referencia; aquí **Manrope** (sustituto indicado), cargada con `next/font` como `--font-manrope` → `--font-sans`.
- Solo pesos **400** (cuerpo, navegación, UI) y **500** (títulos, etiquetas, botones).
- Tracking negativo en títulos; positivo (+0.04em) solo en eyebrows/etiquetas en mayúsculas.

| Rol | Tamaño | Interlineado | Tracking | Token |
|---|---|---|---|---|
| caption / eyebrow | 12px | 1.6 | +0.04em | `--text-caption` |
| body-sm | 14px | 1.57 | -0.002em | `--text-body-sm` |
| body-md (tablas, campos) | 15px | 1.53 | -0.002em | `--text-body-md` |
| body | 16px | 1.5 | -0.004em | `--text-body` |
| subheading-sm | 18px | 1.44 | -0.005em | `--text-subheading-sm` |
| subheading | 20px | 1.4 | -0.008em | `--text-subheading` |
| heading-sm | 28px | 1.21 | -0.01em | `--text-heading-sm` |
| heading (H1 de página, cifras) | 40px | 1.1 | -0.035em | `--text-heading` |
| heading-lg / display (marketing) | 56 / 88px | 1.04 / 1.0 | -0.04 / -0.05em | — |

Escala cerrada: no interpolar tamaños. Nada bajo 12px ni sobre 88px.

## Espaciado, radios y sombras

- Base 8px: `--space-8 … --space-80`. Máximo de contenido 1200px (`--page-max-width`). Padding de tarjeta 24px, separación entre elementos 16px.
- Radios: botones e inputs 12px · tarjetas 16px (grandes 24px) · insignias, pestañas y avatares píldora/círculo. **Los botones nunca son píldora.**
- Sombras al 8 %: `--shadow-md-3` (botones, ítem activo), `--shadow-md-2` (tarjetas, botón secundario), `--shadow-lg` (avisos flotantes).
- Toda tarjeta lleva **borde 1px `--color-cloud` + `--shadow-md-2`**: el borde define el canto, la sombra eleva.
- Máximo dos niveles de elevación por pantalla.

## Superficies

| Nivel | Valor | Uso |
|---|---|---|
| 0 Lienzo | blanco | Fondo del contenido |
| 1 Cloud wash | `--color-paper` | Barra lateral, cabeceras de tabla, hover, tintes de sección |
| 2 Tarjeta | blanco + borde cloud + sombra | Tarjetas, estadísticas, formularios |
| 3 Panel de producto | `--color-midnight-indigo` | Uso puntual (vista previa / demo). Sin sombra; texto blanco; acentos `--color-indigo-glow`; bordes `rgba(255,255,255,.1)` |

## Componentes

- **Botón principal** (`data-variant="default"`): fondo `--color-indigo-core`, texto blanco 16px/500, padding 12px 18px, radio 12px, `--shadow-md-3`. Hover: `--gradient-indigo-core`. Es el único relleno saturado.
- **Botón secundario** (`outline`): blanco, texto midnight, borde hairline, `--shadow-md-2`. Hover: fondo paper.
- **Botón fantasma** (`.link-btn`): sin fondo ni borde, texto índigo; subrayado solo en hover.
- **Insignia** (`.badge`): píldora, padding 4px 12px, 12px/500, sin borde ni sombra, tintes de la tabla de estados.
- **Pestañas / control segmentado** (`.segmented`): contenedor píldora blanco con borde cloud; activa en índigo con texto blanco; inactivas slate.
- **Campos**: blanco, borde hairline, radio 12px, padding 10–16px; placeholder mist; foco con borde índigo + anillo `--ring`.
- **Tarjeta de opción** (`.choice`): radio 16px; icono en círculo paper con icono índigo; seleccionada con borde índigo y fondo paper.
- **Avatar**: círculo, borde 2px cloud; seleccionado 2px índigo.
- **Aviso flotante** (`.toast`): esquina inferior derecha, borde cloud, `--shadow-lg`.

## Sí / No

- Sí: índigo como único color saturado; texto de cuerpo en graphite-violet; tarjetas con borde + sombra; tracking negativo en títulos.
- No: añadir otros colores de marca saturados; gradientes en texto de cuerpo, bordes o fondos funcionales; sombras sobre superficies oscuras; texto `#333b52` sobre `#0d0f2c`; botones píldora; pesos distintos de 400/500.
