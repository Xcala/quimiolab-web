# Quimiolab — Sitio nuevo en Astro: bitácora y estado

Plan: `claude/WEB_PLAN_MIGRACION_SEO.md`. Método: skill `migracion-web-astro`.

## Dónde está todo
- Código: `G:\Mi unidad\Quimiolab\Quimiolab - Agent\web\` (por crear; excluir `node_modules` y `dist` de la sincronización de Drive).
- Export crudo del WP: `web\export\quimiolab-wp-export-2026-09-30.json` (6,7 MB) + `web\export\images_manifest.txt` (1.883 URLs). Descargados a Descargas el 2026-09-30 desde la sesión de wp-admin; Nicolas los mueve a la carpeta.
- Línea base: `web\linea-base\` — CSV de leads de Fluent Forms (Contact Form Demo, 1.216 entradas al 2026-09-30).
- Diseño aprobado del home: `Quimiolab\Sitio Web 2026\quimiolab-home-diseno.html` y Artifact "Quimiolab Home".
- Contenido consolidado (texto plano, ambos sitios): `Quimiolab\quimiolab-contenido-consolidado.md`.
- Firebase: proyecto por crear (`quimiolab-web`, cuenta nicolas@braindy.co, Blaze con presupuesto US$10).

## Bitácora

### 2026-09-30 — Fase A desde wp-admin (sesión de Nicolas en Chrome)
- **Medición actual en el WP: no existe.** El home en vivo no carga GA4, GTM, píxel de Meta ni Clarity. Corrección del mismo día (Nicolas: "la de Webflow sí tenía"): verificado en Wayback, **el Webflow viejo sí medía** y esos IDs son los que se reutilizan en el sitio nuevo:
  - Snapshot 2023-11-30: `UA-175314292-1` (Universal Analytics, ya apagado por Google), `GTM-PHGTFJG`, píxel de Meta `1194049767926479`.
  - Snapshot 2025-01-18: dos propiedades GA4 `G-MXQPSS996H` y `G-HHFRJLTQWH` (una debería ser la migrada desde la UA, la otra creada aparte: revisar en la cuenta de Google Analytics cuál tiene el historial y cuál se descarta), `GTM-PHGTFJG` y el mismo píxel.
  - El contenedor `GTM-PHGTFJG` sigue publicado hoy y contiene solo etiquetas de **Google Ads** (conversión `AW-378194507` con 4 etiquetas de conversión + conversion linker); no lleva GA4 dentro.
  - Consecuencia: **reutilizar** `GTM-PHGTFJG` (agregando la etiqueta GA4 de la propiedad con historial) y el píxel `1194049767926479`; no crear cuentas nuevas. Hay un hueco de datos desde que el sitio pasó a WordPress (1–2 años sin medición). Se necesita acceso a la cuenta de Google Analytics/Tag Manager/Ads de Quimiolab (¿quién es propietario?).
- **SEO on-page del home hoy:** `<title>` = "Quimiolab – Quimiolab", sin meta descripción, **0 H1**, 0 JSON-LD, canonical correcto (`https://www.quimiolab.com.co/`), sin `hreflang`, sin `meta robots`. Tema Astra + Spectra. Esto confirma que "title idéntico al actual" no aplica para el home: hay que escribirlo (excepción documentada a la regla de la skill; para productos y posts sí se conserva el title actual).
- **Sitemap real (`/wp-sitemap.xml`): 662 URLs** = 57 posts + 50 páginas + 521 productos + 1 categoría + 19 marcas + 5 categorías de producto + 7 etiquetas de producto + 2 autores. Base del `inventario_urls.csv`. Las 2 URLs de autor y las 7 de etiqueta no se conservan (301 al padre).
- **Hallazgo nuevo:** 3 páginas `registro-sanitario-no-invima2025dm-0031196-serial-…` (registros sanitarios INVIMA por serial de equipo). Probablemente son destino de códigos QR impresos en etiquetas: **se conservan con la URL exacta**, sin redirección.
- **Export completo con HTML** hecho por REST API pública (`/wp/v2/pages|posts|media|categories|product_cat|product_brand`) y WooCommerce Store API (`/wc/store/v1/products`): 50 páginas (46 con contenido), 57 posts (57 con contenido), 521 productos (521 con imagen y marca; 514 con descripción corta, **solo 22 con descripción larga**, **0 con SKU**), 26 marcas, 5 categorías, 509 medios. `images_manifest.txt`: 1.883 URLs (15 PDF); hosts: quimiolab.com.co, uploads-ssl.webflow.com (imágenes todavía servidas desde el CDN del Webflow viejo: hay que descargarlas antes de que desaparezcan), minsalud.gov.co, ins.gov.co, gco.iarc.fr.
- **Plugins (14):** activos Duplicate Page, Fluent Forms 6.2.14 + Pro Add On 5.0.0 (incompatible, pide actualizar), Spectra Legacy, Plantillas de inicio (Astra Sites), WooCommerce 11.1.2, WP All Import, WP Chat App (WhatsApp), WP Mail SMTP; inactivos Blogger Importer, Max Mega Menu, OttoKit, Presto Player.
- **Seguridad:** `WP Logo Showcase Responsive Slider and Carousel 3.8.7.1` (Essential Plugin, backdoor confirmado) **desactivado el 2026-09-30** con autorización de Nicolas. Sigue instalado (borrar tras respaldo). Pendiente revisar en el servidor si existe `wp-comments-posts.php` y cambios en `wp-config.php` (el aviso de WordPress.org dice que su limpieza automática no garantiza nada).
- **Leads:** Fluent Forms "Contact Form Demo" tiene 1.216 entradas (eran 1.098 el 11 de septiembre: ~120 en 19 días). Las más recientes son **spam en inglés** (Reino Unido, "changing my box color", enlaces a sitios ajenos): el formulario no tiene protección efectiva. Refuerza honeypot + límite por IP + validación de origen en la Cloud Function, y sugiere filtrar el CSV antes de usarlo como historial. Exportado a CSV con todos los campos. "Denuncias" (6) y "Demo" (1) no se exportaron (el selector de formulario no cambió desde la automatización; hacerlo a mano si se quieren).
- **robots.txt:** estándar de WooCommerce, con sitemap declarado.
- **Definiciones de los 3 formularios exportadas** (Tools → Export forms, no las entradas) a `web\export\forms\`: `fluentform-1-contact-form-demo.json` (Nombre, Email*, Teléfono móvil*, País*, Ciudad, Entidad*, Mensaje*, aceptación de términos; notifica a contactenos@quimiolab.com, asunto "Notificación Contacto Página Web"), `fluentform-3-denuncias.json` (Nombre, Email, Identificación, Teléfono, Descripción*, Área/persona involucrada, adjunto de evidencias, términos*; notifica a contactenos@), `fluentform-4-demo.json` (Nombre, Email, Teléfono, "Marca de interés" select, mensaje, imagen; notifica a contacto@quimiolab.com — buzón distinto, confirmar si existe). **Ninguno tiene honeypot ni captcha activos**, lo que explica el spam. Son la especificación de campos para la Cloud Function `formulario`.
- **Entradas exportadas** (CSV, 2026-09-30) a `web\linea-base\`: Contact Form 1.219 entradas (2025-11-25 → 2026-09-30, o sea el formulario solo tiene 10 meses de historial), Denuncias 6 (5 son spam de gmail con texto aleatorio + 1 prueba de Sandra Mican), Demo 1 (vacía). Clasificación automática del Contact Form (`…-clasificado.csv`, columna `clasificacion`): **~45 leads reales (3,7 %)**, 736 con país distinto de Colombia (Sierra Leone 131, Alemania 73, Polonia 68, Georgia 61, UK 53…), 437 con URL en el mensaje. Los leads reales son casi todos solicitudes de cotización de insumos/kits desde Colombia. Conclusión: el buzón contactenos@ recibe ~6 spam/día; en el sitio nuevo la Cloud Function debe validar país/idioma además de honeypot y límite por IP, y conviene un aviso de "bloqueado" en Firestore para auditar sin molestar al cliente.

### 2026-09-30 — Fases C y D: proyecto Astro construido y copiado a Drive
- **Código en `G:\Mi unidad\Quimiolab\Quimiolab - Agent\web\`** (101 archivos; `node_modules` y `dist` no van a Drive: `.gitignore`). Astro 7.3.5 + Pagefind 1.5.2, salida estática, `trailingSlash: always`. README con los comandos de PowerShell.
- **Build verificado en el contenedor:** 654 páginas en ~2 s; `check_build.mjs` OK (1 H1 por página, canonical, meta, noindex donde toca, 28 URLs críticas, 0 enlaces internos rotos, 140 redirecciones sin cadenas ni destinos inexistentes). Capturas a 1366 y 390 px sin scroll horizontal en home, marca, producto, listado, sistema, blog y solución.
- **Datos:** `scripts/prep_data.py` convierte el export en `src/data/*.json` + `redirects.csv`. Hallazgos al procesar: los **19 equipos son productos WP con etiqueta "Equipo"** (viven en `/producto/{slug}/`, se conservan); 24 slugs con caracteres codificados (`%ce%b1` = α, `%c2%b7` = ·) se decodifican para el path; 23 marcas tenían página propia en raíz (`/aesku/`, `/vircell/`…) con texto institucional que ahora alimenta `/marcas/{slug}/`; el CMS traía `<h1>` dentro del contenido (se baja a H2); nombres de marca normalizados al manual (Vircell, Dia.Pro, ELITechGroup…) con su color de acento.
- **Rutas finales:** conservadas `/producto/{slug}/` (521), `/contactenos/`, `/nosotros/`, `/politica-de-denuncias-y-no-retaliacion/`, 3 registros INVIMA (noindex). Nuevas: `/marcas/`, `/marcas/{slug}/` (26), `/equipos/`, `/productos/` + `/productos/pagina/N/` (21 páginas de 24), `/soluciones/`, `/soluciones/{linea}/` (+ `/productos/` y `/equipos/`), `/blog/` + `/blog/pagina/N/` + `/blog/{slug}/` (57), `/buscar/` (Pagefind, noindex), `/sistema/` (noindex), `/404`. 301: `/marca/x/` y `/x/` → `/marcas/x/`; posts raíz → `/blog/`; `/linea-*` → `/soluciones/*`; `/categoria-producto/*`, etiquetas, tienda/carrito/checkout/mi-cuenta, sample-page, offerings, `/euformatics/`.
- **SEO/LLM:** JSON-LD Organization + WebSite/SearchAction en todas; BreadcrumbList; Product (sin offers), Brand, Article, ContactPage. Sitemap índice + 5 sitemaps (con imágenes), `robots.txt` (bloquea /buscar, /sistema, /api; permite GPTBot/ClaudeBot/PerplexityBot), `llms.txt`, RSS del blog.
- **Sistema de diseño:** `global.css` con tokens primitivos → semánticos, tema oscuro propio (3 bloques), escalado fluido 16→20 px de 1440 a 1920, tokens de movimiento, estados completos; `/sistema/` documenta color, tipografía, logos, botones, campos, alertas, íconos (28), componentes y cortes (480/640/760/860/900/980/1080). Logos Quimiolab y SD BIOSENSOR como componentes `fill=currentColor` desde los SVG reales; 21 logos de aliados extraídos del manual de marca v2_11 a `public/marcas/`.
- **Consentimiento y medición:** Consent Mode v2 (todo denegado; `ql-consent` {a,m,t}, 12 meses; "Preferencias de cookies" en el pie); GTM `GTM-PHGTFJG` solo en producción (`PUBLIC_NOINDEX=1` lo apaga). La etiqueta GA4 y el píxel van dentro del contenedor GTM (pendiente 11).
- **Formularios:** `FormularioContacto.astro` (contacto y cotización con producto) envía JSON a `/api/form` con honeypot `sitio_web`; validación en cliente con mensajes en español; `firebase.json` ya trae el rewrite a la función `formulario`. **La Cloud Function todavía no existe** (Fase F).
- **Imágenes:** siguen apuntando al CDN del WP/Webflow (Fase E pendiente: `download_images.py` en el PC → WebP → `image-map.json`). `Imagen.astro` ya declara width/height.
- Datos de relleno a reemplazar: número de WhatsApp `573000000000`, horario "8:00 a. m. – 5:00 p. m.", sello "ICONTEC · ISO 9001" (confirmar norma vigente). Nota: el WP dice "Fundada en 1996" (el Webflow viejo decía 1992): se usó 1996; confirmar con el cliente.

### 2026-09-30 — Lenguaje visual 2026 aplicado al sitio
- Tokens nuevos en `global.css`: `--grad-navy` / `--grad-navy-v` (#001A4D → #002468 → #003087, 35°/160°), `--navy-700 #002468`, `--inst-500 #044495`, `--sd-500 #004A98`, radio y gutter bento (1 rem / 0,8125 rem), `--sombra-bento`, `--sombra-glass`. Clases: `.seccion-navy` ahora lleva degradado + 2 orbes difuminados (`::before/::after`, azul marca), `.orbe`/`.orbe-sd` (tercer orbe, solo portada y cierre), `.glass` y `.glass-oscuro`, `.tinte`/`.tinte-2` (blanco → color del aliado al 14 %), `.bento`, `.endoso` (UNA EMPRESA DE + SD Biosensor), `.qlupa-deco`. Titulares Poppins 700 tracking −0,025em; eyebrows Roboto 700 tracking 0,2em; negritas de la prosa en navy.
- Home: hero en degradado con 3 orbes (uno SD), foto de fondo blur 6 px, endoso SD arriba a la derecha, cifras y testimonios en glass, catálogo sobre tinte, tarjeta de equipos con Q-lupa decorativa, contacto en degradado con orbes. Footer: degradado navy con orbe y endoso "Una empresa de SD Biosensor" en vez del lockup de distribuidor.
- Ficha de producto/equipo: hero a sangre en degradado navy con esquinas inferiores redondeadas, **Q-lupa oficial en el color del aliado detrás del equipo**, brillo del aliado aclarado, packshot delante (se monta sobre la tarjeta glass de la intro), logo del aliado en placa blanca arriba a la derecha, título display a la izquierda; página de contenido con tinte del aliado al 14 %; garantías con palabras clave en negrita navy.
- Página de marca: cabecera en degradado navy con Q-lupa del color del aliado y brillo; intro sobre tinte del aliado.
- `/sistema` tiene la sección "0. Lenguaje visual 2026" con demos de degradado, glass, tinte y endoso.
- Nota técnica: los estilos scoped de Astro no alcanzan a los componentes hijos (`LogoQLupa`); las reglas de tamaño/posición de la Q-lupa van con `:global(.q-hero)` dentro del contenedor. Artifact "Quimiolab Sitio Astro" republicado (v3) con este lenguaje.
- Pendiente con el cliente (del lineamiento): fórmula oficial del endoso ("Una empresa de" vs "Compañía del grupo") y logo negativo oficial de SD Biosensor.

### 2026-09-30 — Acentos, campañas y patrones (corrección "muy azul")

Nicolas: el sitio estaba muy azul; faltaban los colores de acento del manual, los patrones y los fondos de las piezas de social y del portafolio (regla 60/30/10, ver `feedback_color_60_30_10`). Aplicado:

- **Patrones del sistema** extraídos del manual `brand/quimiolab-sistema-de-marca-v3_00.html` → `public/patrones/` (adn, reticula-q, lente, red-molecular, ondas, microplaca, cromatograma en SVG + `panel-adn-diagonal.webp` rasterizado a 1600×900 desde el SVG de 1 MB). Se usan como **máscara** (`.patron` + `.patron-adn`… dentro de `.con-patron` o `.seccion-navy`) para colorearse con `--patron-color`; 4–7 % en claro, 12–18 % en oscuro (`.patron-oscuro`); un patrón por sección.
- **Tokens nuevos** en `global.css`: acentos del manual (`--brillante` #00CDF4, `--amarillo` #FFCB2B, `--teal`, `--verde`, `--verdoso`, `--nube`, `--hielo`…), degradado oficial de marca `--grad-marca` (#0075DA → #00C0E4, ahora en el botón primario y avatares), colores de campaña por tema clínico (`--camp-*`) y color por línea: Diagnóstico = verde #319638, Diagnóstico molecular = teal #0E8CA9, Investigación = violeta #6B3FA0, Point of Care = naranja #E8622A (`--linea-{slug}`).
- **Duotono** (`.duotono`): foto en escala de grises + color de campaña en *screen*, como en el manual (sombras al color, luces claras). Se usa en los hubs del home, en las tarjetas de `/soluciones/` y en la portada de cada línea.
- **Home** por sección: hero con el panel de ADN diagonal (16 %) y eyebrow/énfasis en Azul Brillante; hubs en duotono con chip blanco, punto y barra en el color de la línea; catálogos sobre tinte + microplaca (4,5 %), tarjeta de equipos navy con retícula Q; nosotros sobre `.nube` con la textura "ADN clara" (hélice blanca) y pilares en rosa/teal/verde; resultados con red molecular y signos "+" y comillas en amarillo; blog con cromatograma suave; contacto con ondas; pie con retícula Q y degradado corregido (ya no iba a navy más oscuro).
- Líneas, marcas, fichas de producto, nosotros, contáctenos, marcas y blog llevan su patrón (aliado/campaña) sobre el tinte. `/sistema/` documenta acentos, campañas, patrones y duotono.
- Bug arreglado de paso: las alertas del formulario (`.alerta[hidden]`) se mostraban siempre porque `display:flex` le ganaba al atributo `hidden`.
- Nuevo `scripts/build_artefacto.py` (dist → carpeta del artefacto: enlaces relativos, `_astro`→`astro`, placeholders para imágenes externas, sin GTM). Artefacto "Quimiolab Sitio Astro" republicado (v4).

### 2026-09-30 — Patrones más sutiles, scroll arriba y pasada UX (skills escalado-fluido, negritas-escaneo, ui-ux-pro-max)

- Nicolas: demasiadas texturas. Quedan solo en hero del home (panel ADN 10 %), "Nosotros" (ADN clara al 50 %), "Resultados" (red molecular 8 %) y en las cabeceras navy de líneas, marcas y fichas (7–8 %). Sin patrón en catálogos, blog, contacto, listados ni en el pie, que vuelve a su degradado original.
- Toda navegación a otra página abre arriba (script en `Base.astro`: `scrollTo(0,0)` al cargar salvo en `back_forward` o con `#ancla`, para conservar el scroll al volver atrás).
- **escalado-fluido**: ya cumplía (todo en rem, clamp 16→20 px entre 1440 y 1920). Medición: raíz 16 px hasta 1440, 18 px a 1680, 20 px desde 1920; contenedor 1200→1500 px; sin saltos. Se corrigió un desborde horizontal entre 981 y 1100 px (menú completo no cabía): el menú colapsa a hamburguesa desde 1100 px.
- **negritas-escaneo**: `<strong>` en leads y textos de hubs/pilares del home (2–3 fragmentos por párrafo, en el color de texto principal; blanco sobre navy), regla global `p strong { color: var(--marca) }`.
- **ui-ux-pro-max** (checklist §1–§3 y §5): feedback de pulsación en botones (`scale(.98)`), `touch-action: manipulation`, tap targets ≥ 44 px en listas y sugerencias del hero, `scroll-margin-top` para anclas bajo el menú fijo. Ya existían: focus visible 3 px, `prefers-reduced-motion`, labels visibles + autocomplete + errores junto al campo, `aria-current` en el menú, skip link, width/height en imágenes, fuentes con `display=swap`.
- Artefacto republicado (v5); archivos en Drive.

### 2026-09-30 — Home orientado a conversión (diagnóstico UX/UI + neuromarketing aplicado)

Nueva estructura del home, en este orden: hero → franja de confianza → franja de marcas → equipos protagonistas → soluciones por línea → nosotros + cifras + testimonios (navy) → micro-compromisos → blog (destacado + lista) → contacto.

- **Hero**: titular orientado al resultado ("Equipos y reactivos de diagnóstico con soporte científico en Colombia"), lead con el costo de no actuar, buscador como acción principal, un solo CTA primario ("Solicitar cotización" → `/contactenos/?tema=cotizacion`), enlace secundario a equipos y promesa de respuesta el mismo día hábil. A la derecha, el equipo protagonista (Helios, `public/img/helios.png`) sobre la Q-lupa con brillo, logo AESKU en placa y mini-ficha glass. Las cifras salieron del hero.
- **Franja de confianza** (`.garantias`, bento de 6): INVIMA, ISO 9001, respuesta el mismo día hábil, soporte técnico en Bogotá con cobertura nacional, capacitación incluida, +30 años.
- **Equipos protagonistas**: carrusel con scroll-snap de 6 equipos (Helios, Optilite, VirClia Lotus, ELITe InGenius, F2400, Kryptor Compact Plus) con halo en el color del aliado, logo en placa, "Ficha técnica" y "Solicitar demo" (→ `#cotizar` de la ficha).
- **Cifras con contexto** en "Nosotros": +30 años, marcas, plataformas con soporte, referencias (salen de los datos, no inventadas). Se retiraron "+30.000 pruebas / +15.000 pacientes" del sitio viejo por no ser comparables para un comprador de laboratorio.
- **Micro-compromisos** (`#siguiente-paso`): Catálogo 2026 en PDF, Demo de 20 min, Disponibilidad de una referencia → todos van a `/contactenos/?tema=…`; el formulario preselecciona el tema desde la URL (`FormularioContacto.astro`) y tiene dos temas nuevos: `catalogo` y `disponibilidad`.
- **Header**: CTA "Cotizar" (antes "Contáctenos"). **WhatsApp flotante** global (`BotonWhatsApp.astro` en `Base.astro`, número placeholder `573000000000`).
- **Blog**: artículo destacado con imagen en duotono teal + lista de 3.
- Íconos nuevos: `reloj`, `mapa`, `sello`.

**Pendientes con el cliente que abre este home**: logos de clientes para una franja de prueba social (Compensar, VID, RVG…, con permiso); número real de WhatsApp comercial; confirmar que "Registro INVIMA en todos los productos", "capacitación incluida" y "respuesta el mismo día hábil" son promesas que Quimiolab puede sostener; PDF del catálogo 2026 para el envío automático (o enlace de descarga directa).

### 2026-09-30 — Movimiento web en 3 capas (skill movimiento-web) + Fase E ejecutada

- **Fase E**: Nicolas corrió `npm run images` en `C:\quimiolab-web` (copia local del proyecto; `node_modules` no puede vivir en Drive: Drive corrompe la instalación). 485/486 imágenes descargadas a `public/media/` en WebP y `src/data/*.json` reescritos; una fallida en `export/imagenes-fallidas.txt`. Flujo de trabajo: código en Drive, ejecución en `C:\quimiolab-web` (`robocopy … /E /XD node_modules dist .astro` para traer cambios; `robocopy` de `public\media` y `src\data` de vuelta).
- **Capa 1** (todo el sitio): `src/styles/motion.css` + `src/scripts/motion.ts` (cargado desde `Base.astro`): aparición al hacer scroll (solo lo que está bajo el primer pantallazo, escalonado 70 ms), tilt 3D con mouse en `.equipo-card .fig`, `.tarjeta.producto .fig`, `.foto img`, `.destacado .img` (máx. 5°, con glare), parallax CSS nativo en la foto de Nosotros (`data-parallax`).
- **Capa 2**: View Transitions (`@view-transition { navigation: auto }`), menú fijo (`.cabecera-sitio` = `site-nav`), foto del post que "vuela" de la tarjeta a `#hero-img` (`Imagen` acepta `id`; `blog/[slug]` pasa `heroImg` a Base para el `<link rel="expect">`).
- **Capa 3**: GSAP 3 (ScrollTrigger + SplitText) solo en la home (`<Base gsap>` → `<html data-gsap>`; `gsap-hero.ts` importado bajo demanda). Home: H1 y títulos de sección `words`, hero `rise`, escena y sello `pop`, franja de confianza `fan`, cifras `count`. Sin `type` (el H1 es el LCP) y sin scroll infinito.
- Verificado con Playwright: CLS 0, tareas largas 0 ms, sin desbordes a 390/1366, nada oculto con reduced-motion ni sin JS. `/sistema/` tiene la sección "Movimiento" con la tabla de atributos. Respaldo previo en `_respaldo_motion_2026-09-30/` (contenedor).
- Ojo: el artefacto de claude.ai no ejecuta scripts, así que ahí no se ven las animaciones; se revisan con `npm run dev` en el PC.

### 2026-09-30 — Vista previa publicada en Firebase Hosting

- Proyecto Firebase creado por Nicolas con `firebase projects:create quimiolab-web` (cuenta nicolas@braindy.co). `.firebaserc` → `quimiolab-web`.
- Canal `vista-previa`: **https://quimiolab-web--vista-previa-9l92itmo.web.app** (expira 2026-10-30). 1.901 archivos, 654 páginas, `noindex, follow` en todas (verificado), 140 redirecciones, sin rewrite al formulario (el envío falla hasta la Fase F).
- Flujo para actualizar: en `C:\quimiolab-web` → `robocopy` desde Drive + `npm run deploy:preview`; la URL se mantiene. `build:preview` ahora es `cross-env PUBLIC_NOINDEX=1 npm run build` para que `check_build` sepa que es vista previa.
- Los avisos "Unable to add channel domain to Firebase Auth" son normales (el sitio no usa Auth).
- Sitio de producción reservado en `https://quimiolab-web.web.app` (aún vacío); el dominio se conecta al final de la migración.

### 2026-09-30 — Ajustes tras la primera revisión de Nicolas en la vista previa

- **Equipos del home**: ya no es carrusel con barra de scroll en escritorio; retícula de 3 columnas (2 filas, 6 equipos), 2 columnas en tablet y carrusel con snap sin barra visible solo en móvil (< 640 px). Packshots con `mix-blend-mode: multiply` para que el fondo blanco de las fotos se funda con el tinte del aliado.
- **Pie siempre abajo** (`global.css`): `body { min-height: 100dvh; display: flex; flex-direction: column }` + `main { flex: 1 0 auto }`. Verificado en 1366/1920/390. Propuesta de skill `pie-siempre-abajo` para reutilizar.
- **Blog**: WordPress repetía la portada como primera imagen del cuerpo (misma foto en otro tamaño); `blog/[slug].astro` la quita comparando el nombre base. 0 de 57 posts con duplicado.
- **Páginas de línea** (`soluciones/[linea]`): descripción de portada escrita a mano (la del CMS era un pegote de kickers); la intro del CMS se corta antes del bloque de logos de marcas (que ya se muestra aparte) y se diagrama a dos columnas (kicker en color de campaña + título | párrafo).
- **Slider del hero**: los puntos son radios + labels, así funcionan también sin JS (artefacto): al elegir uno se detiene la rotación CSS y muestra ese equipo; la Q-lupa y el brillo toman el color del aliado por CSS (`--c0…--c4` + keyframes) y por JS en el sitio real.
- Artefacto v16. Para actualizar la vista previa de Firebase: `robocopy` + `npm run deploy:preview`.

### 2026-10-07 — Hero simplificado, botón «volver arriba», contraste y **editor in situ** (skill editor-in-situ)

- Hero: H1 global «La ciencia detrás de cada resultado» (2 líneas), lead con las 4 áreas, sin eyebrow, sin «Frecuentes» ni promesa; mini-ficha del slider siempre en placa blanca (en tema oscuro quedaba navy sobre navy). `BotonArriba.astro` en todas las páginas (aparece tras una pantalla, sobre el de WhatsApp). Artefacto v19.
- **Editor in situ para el cliente** (home, nosotros, contáctenos), adaptado del skill `editor-in-situ` (Tinyroots, React) a Astro estático **en TypeScript puro, sin React**:
  - Entrada: `/?edit`, `/nosotros/?edit`, `/contactenos/?edit` → Google Sign-In (Firebase Auth) → solo correos de `ADMINS` (`src/editor/config.ts`) y de `firestore.rules`. Lista actual: nicolas@braindy.co, leidy.carrillo@, daniela.pava@, liliana.ramirez@, danilo.cabrera@ (quimiolab.com) y felipe.na@sdbiosensor.com. Pendiente confirmar si «Lady» es Leidy Carrillo o Lady Laura García (ladylaura.garcia@quimiolab.com).
  - Qué se edita: textos (contentEditable, 65 bloques en home, 12 en nosotros, 13 en contáctenos), fotos (subir → WebP ≤ 1600 px/≤ 750 KB como data URL, enlace, encuadre 3×3, alt, «Original»), destino de botones (página del sitio, WhatsApp, web, correo, teléfono), secciones (subir/bajar/ocultar; 8 en home, 3 en nosotros). Sin plantillas de secciones nuevas (fase 2 si el cliente las pide).
  - Datos: colección `page_contents`, un documento por bloque `{content, href, alt, pos, page, updatedAt, updatedBy}` + `layout__<página>` `{sections}`; borrador en memoria → **Publicar** en un batch; «Descartar» recarga; aviso al salir con cambios.
  - Cómo llega a los visitantes: script de 8 KB (`src/scripts/contenido.ts`) en toda página con `data-ed-page` lee lo publicado por REST de Firestore (sin SDK) con caché de 10 min en localStorage y lo aplica; además el build hornea lo publicado en el HTML (`prebuild` → `scripts/fetch_content.mjs` → `src/data/contenido.json`; `scripts/aplicar_layout.mjs` reordena/oculta secciones en `dist`). El bundle de Firebase (500 KB) solo se descarga con `?edit`.
  - Marcado: componentes `Ed`, `EdImg`, `EdLink` (`src/components/`), ids `pagina_seccion_elemento` (nunca se renombran), `data-ed-sec`/`data-ed-label` en secciones, `<Base editable="home">`. En modo edición no corre GSAP ni navegan los enlaces.
  - Verificado con Playwright: sin `?edit` el HTML es idéntico; con `?edit` (modo demo `PUBLIC_ED_DEMO=1`) chips, barras, paneles y contador funcionan en 1366 y 390 px; sin errores de consola.
  - **Pendiente de Nicolas en la consola de Firebase** (pasos en `README.md`): habilitar Google en Authentication + dominios autorizados, crear la base de Firestore, crear la app web y pegar `apiKey`/`appId` en `src/editor/config.ts`, `firebase deploy --only firestore:rules`, `npm install` (nueva dependencia `firebase`) y `npm run deploy:preview`. Hasta entonces `?edit` muestra «Falta configurar Firebase» y el sitio público no cambia.

### 2026-10-08 — Paso a Claude Code, repositorio en GitHub y Firebase del editor

- Proyecto en `C:\quimiolab-web` con git; repositorio privado **https://github.com/Xcala/quimiolab-web** (rama `main`). `linea-base/` (leads con datos personales) y `desktop.ini` quedan fuera de git (`.gitignore`).
- `src/editor/config.ts` con `apiKey` y `appId` de la app web (valores públicos; la protección real son las reglas). `firebase.json` regenerado (ahora incluye `firestore`) y `firebase deploy --only firestore:rules` publicado.
- Vista previa actualizada con `npm run deploy:preview` (`check_build: OK`; vence el 2026-11-05).
- Falta en la consola: Google habilitado en Authentication + dominios autorizados (vista previa, `localhost`, luego `www.quimiolab.com.co`); opcional restringir la `apiKey` por referente en Google Cloud.

### 2026-10-08 — Editor in situ, fase 2: fondos, secciones nuevas y más fotos

Nicolas probó el editor en la vista previa (entra con Google y edita textos) y pidió: cambiar fotos, fondos, agregar y quitar secciones, y un CMS para el contenido dinámico. Plan acordado en 4 fases: (1) editor de páginas, (2) fotos en Firebase Storage, (3) panel `/admin/` para blog, productos/equipos, marcas y líneas sobre Firestore, (4) build + deploy automático al publicar. **Fase 1 hecha:**
- `src/editor/secciones.mjs` (JS plano, compartido por editor, script de visitantes y `scripts/aplicar_layout.mjs`): fondos de la marca (blanco, gris, nube, tinte, navy), patrones (uno por sección) y 8 plantillas (texto + foto, foto + texto, llamado a la acción, cifras, tres tarjetas, testimonio, solo texto, preguntas frecuentes). Estilos `.pl-*` en `global.css`.
- `layout__<página>.sections` ahora guarda `{ key, hidden?, bg?, patron?, tpl? }`. Las secciones agregadas usan `key = x<aleatorio>` y sus bloques son documentos normales `<página>_<key>_<campo>`. Se borran con la papelera; las del diseño original solo se ocultan.
- Barra de cada sección: subir/bajar, ocultar, **fondo** (solo secciones `.seccion` de contenido; «Como el diseño» vuelve al original guardado en `data-ed-orig-clases`/`data-ed-orig-patron`), **+ agregar debajo**, **borrar** (agregadas).
- Fotos nuevas editables en home: fondo del hero (`home_hero_fondo`), 5 packshots del slider (`home_slide_<k>_foto`), fondo de contacto (`home_contacto_fondo`). Contáctenos tiene sección `principal` para poder agregar secciones.
- Reordenar mueve cada sección con lo que la sigue hasta la próxima (la franja de marcas va pegada a «Garantías»); antes, en el navegador, la franja se iba al final.
- Build: `aplicar_layout.mjs` hornea orden, ocultas, fondos/patrones y secciones agregadas con lo publicado. Verificado con contenido simulado, en el editor demo (1366 y 390, claro y oscuro, sin scroll horizontal) y en la vista de visitante con caché.
- Probar sin Firebase: configuración `dev-editor-demo` en `.claude/launch.json` (`PUBLIC_ED_DEMO=1`, puerto 4322) → `/?edit`.

### 2026-10-08 — Editor in situ: pulido de UX (antes del panel /admin/)

Nicolas preguntó si este era el mejor UX para editar. Diagnóstico: el enfoque (edición sobre la página para lo de marketing + formularios para el catálogo) es el correcto, pero faltaban red de seguridad y menos ruido. Hecho:
- **Borrador automático** en el equipo (`ql_ed_borrador_v1:<página>` en localStorage) y recuperación al volver, con aviso. «Salir» ya no pregunta: el borrador queda guardado.
- **Deshacer/rehacer** (botones y Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y) para todo: textos (agrupados por pausa de escritura), fotos, destinos, secciones, fondos. Estado = cambios pendientes + secciones; `pintarEstado` repinta cualquier estado.
- **Historial de versiones**: cada «Publicar» guarda la página completa en `page_versions` (reglas: solo admins leen/crean; no se edita ni borra). Panel «Historial» → «Cargar» una versión o «Volver al diseño original» como borrador. `Ed` guarda el texto del código en `data-ed-def` cuando hay algo publicado, para poder volver al original.
- **Vista previa** en marco (escritorio o celular de 390 px reales) con `?borrador=1`: el script de visitantes aplica lo publicado + el borrador, sin controles.
- **Menos ruido**: contornos, chips y barras de sección solo al pasar el mouse o tocar (prueba de posición, funciona bajo capas como el scrim del hero); botón «Resaltar» para verlo todo; al entrar se resalta 2 s. Tocar una foto abre su panel.
- **Barra de formato** al seleccionar texto: negrita (`<strong>`), destacado (`<em>`), enlace (no dentro de botones), quitar formato. El HTML se limpia al guardar (b→strong, i→em, sin span/style/class ni atributos `data-astro-*`).
- Corregido: el aviso de cookies tapaba el editor (selector `#aviso-cookies`). HTML del sitio ahora con `Cache-Control: max-age=0, must-revalidate` (antes Firebase servía las páginas con 1 h de caché y Nicolas veía la versión vieja tras un deploy).

### 2026-10-08 — Panel de contenido `/admin/` (fase 3)

- **`/admin/`** (noindex, fuera de robots y de Pagefind): mismo ingreso con Google y misma lista `ADMINS`. Pestañas Blog, Productos y equipos, Marcas, Líneas. Lista con búsqueda (sin tildes), filtros por estado (borrador, editado, nuevo, oculto), por tipo y por marca, e insignias. Ficha con formulario por tipo, editor enriquecido (párrafo/título/subtítulo/cita, negrita, cursiva, listas, enlace, quitar formato; lo pegado de Word se limpia), fotos, dirección (slug fijo una vez publicada), «Visible en el sitio», vista previa con los estilos reales del sitio, historial por elemento («Restaurar» como borrador, incluido el original). Botón «Editar páginas» lleva al editor in situ.
- **Modelo de datos**: la base sigue siendo el export (`src/data/*.json`, servido al panel como `/admin/datos.json`). Firestore guarda solo diferencias: `cms/{tipo__slug}` = `{ tipo, slug, datos }` (campos distintos a la base + `_nuevo` / `_oculto`), lectura pública; `cms_borradores` (autoguardado cada 1,2 s, compartido entre equipos), `cms_versiones` y `cms_media` (fotos WebP ≤ 750 KB como data URL), solo admins salvo `cms_media` que es pública. Reglas desplegadas.
- **Fotos sin Storage**: `scripts/fetch_cms.mjs` (prebuild) baja `cms` a `src/data/cms.json` y convierte cada `cms:<id>` en `public/media/cms/<id>.webp`. Si luego se activa Storage, se puede migrar sin cambiar el panel.
- **Build**: `src/lib/data.ts` combina base + `cms.json` (cambios, nuevos, ocultos; productos↔equipos según `es_equipo`; conteos de marcas recalculados). Todas las páginas, listados, sitemaps, búsqueda y `llms.txt` salen de ahí. Verificado: producto renombrado, artículo nuevo (página, listado, sitemap) y marca oculta (sin página ni enlace).
- Los campos enriquecidos solo se reescriben si se tocan (no se «limpia» el HTML del WordPress al editar otro campo).
- **Pendiente (fase 4)**: lo publicado en el panel aparece en el sitio con el siguiente `npm run deploy:preview`/`deploy`. Falta el build + deploy automático al publicar.

### 2026-10-08 — Recorridos guiados y guía «Cómo entrar y editar» (skill recorrido-guiado)

- Motor del skill copiado a `src/tour/` (`tour.js`, `tour.css` con tokens de Quimiolab) y pasos en `src/tour/recorridos.ts`. Tres recorridos, cada uno se abre solo la primera vez (localStorage `tg-tour-<id>`), con `?tour=1` (se consume una vez) y con el botón **?**:
  - `editor` (`?edit`, 11 pasos): textos y negritas, fotos, botones/destino, barra de secciones, resaltar, deshacer y borrador, vista previa, historial, publicar. Marca los elementos de cada página al abrirse (primer texto, primera foto visible, primer botón, primera barra con pincel) y activa «Resaltar» mientras dura.
  - `panel` (lista de `/admin/`, 8 pasos) y `ficha` (formulario, hasta 11 pasos). Los pasos sin elemento en la pantalla se omiten y la numeración se recalcula (marcas y líneas no tienen foto).
- **Guía `/admin/guia/`** (noindex): dos lugares para editar con botones «Abrir con el recorrido», cómo entrar paso a paso (cuenta autorizada, ventana emergente de Google, salir), páginas, contenido, buenas prácticas con criterios (títulos 40–70 caracteres, resúmenes ≤ 300, negrita 2–3 palabras por párrafo) y problemas frecuentes. Enlazada desde ambas pantallas de ingreso y el final de cada recorrido. El antiguo panel de ayuda del editor se reemplazó por el recorrido.
- Ajustes al motor del skill (vale la pena llevarlos al skill): el oscurecido ahora es un velo con hueco (`clip-path`), porque Chrome no pintaba la sombra de `200vmax`; en móvil, si el elemento está en la mitad inferior (barra fija), la tarjeta va arriba.
- De paso: los chips del editor ignoran fotos con `visibility: hidden` / `aria-hidden=""` (slides inactivos del hero); la cabecera del panel deja de ser fija en pantallas angostas (tapaba la barra de formato); barra de herramientas de Astro desactivada en desarrollo.

### 2026-10-08 — Guía rediseñada y videos de ejemplo

- `/admin/guia/` rediseñada con el mismo contenido: portada navy con las dos tarjetas de acceso (abrir con recorrido / ver video), índice lateral fijo que marca la sección (fichas horizontales en móvil), pasos en línea de tiempo con imitaciones de la interfaz (Entrar con Google, Destino, Publicar, «Esta cuenta no puede editar»), atajos de teclado, buenas prácticas en tarjetas «Mejor / Que» y problemas frecuentes desplegables.
- **Videos** `public/video/guia-editor.mp4` (1:16) y `guia-panel.mp4` (0:40), con póster `.jpg`: grabados del editor y el panel reales en modo demo, con cursor visible, subtítulos y tarjetas de título. Se regeneran con `node scripts/video_guia.mjs [guia-editor|guia-panel]` (servidor `dev-editor-demo` encendido; usa el Chrome del equipo vía `playwright-core` + screencast de DevTools y el ffmpeg del sistema, sin descargar navegadores).
- Correos de Quimiolab confirmados como editores: Lady Carrillo = **leidy.carrillo@quimiolab.com** (se resuelve la duda de «Lady») y daniela.pava@quimiolab.com.

### 2026-10-08 — Ingreso con enlace al correo (Outlook) y red animada en el hero

- Los correos de Quimiolab son de **Outlook/Microsoft**, no de Google: se agregó ingreso **con enlace al correo** (sin contraseña) en el editor y el panel (`src/editor/ingreso.ts`): se escribe el correo autorizado → llega un enlace de `noreply@quimiolab-web.firebaseapp.com` → al abrirlo queda dentro (si se abre en otro equipo pide confirmar el correo). «Entrar con Google» queda como alternativa. Solo los correos de `ADMINS` pueden pedir el enlace. **Requiere en Firebase → Authentication → Método de acceso: «Correo electrónico/contraseña» con «Vínculo del correo electrónico (acceso sin contraseña)» activado.**
- Guía, recorridos y videos actualizados (ya no dicen «cuenta de Google»); problemas frecuentes: no llega el correo (no deseado / «Otros» en Outlook), enlace vencido, abierto en otro equipo.
- **Hero del home**: red de nodos animada en `canvas` (`src/scripts/red-hero.ts`) que reemplaza el patrón estático del hero; los nodos flotan y se enlazan, y los cercanos al puntero lo siguen y se conectan con él (Azul Brillante). Densidad según el área (menos en móvil), pausa fuera de pantalla o con la pestaña oculta, quieta con «reducir movimiento». Solo en el hero, como prueba.
- Correo de entrega a Leidy Carrillo y Daniela Pava como borrador en Gmail de Nicolas, programado para el 2026-10-08 a las 7:00 a. m. (Colombia) con la tarea `enviar-correo-quimiolab-editores`.

### 2026-10-15 — Preparación del lanzamiento: dominio www.quimiolab.com, mapa de URLs y producción

Autorizado el lanzamiento. Decisiones de Nicolas: **dominio principal www.quimiolab.com** (quimiolab.com.co, www.quimiolab.com.co y quimiolab.com redirigen 301 conservando la ruta, configurado como redirección de dominio en Firebase), formularios guardados en el panel, páginas faltantes con el texto del Webflow, WhatsApp +57 321 482 4921 / +57 313 269 1485, formularios a milacontigo@quimiolab.com.
- **Mapa de URLs** (`docs/mapa-urls.csv`, `scripts/verificar_urls.mjs`, que respeta el orden de Firebase: redirecciones antes que archivos): 664 URLs del WordPress en vivo + rutas del Webflow. Probado en Firebase: 798/798 responden 200 con ≤ 1 redirección. Lección: en Firebase las redirecciones ganan a los archivos; un comodín como `/blog/**` crea bucles. Solo hay comodines para prefijos que ya no existen (`/marca/`, `/equipo/`, `/evento-cientifico/`, `/linea/`, `/portafolio/`, `/caso/`…), y redirecciones exactas para marcas y equipos del Webflow (slugs del consolidado).
- Congelación de contenido: desde el export solo cambiaron 2 registros INVIMA nuevos (15-oct) → `scripts/importar_paginas_wp.mjs` (también trajo `/molbio/`, página de marca sin catálogo). Redirecciones para /author/*, /category/uncategorized/, /categoria-producto/sin-categorizar/, /eventos/.
- Sin dependencias del WordPress: PDF de la política de datos → `public/documentos/`, última imagen de un post → `public/media/`.
- Páginas nuevas (`PaginaSimple` + `TarjetaCanal`): /politica-de-datos/ (responsable, derechos Ley 1581, cookies, PDF oficial QGGES-25 v.03), /trabaja-con-nosotros/, /linea-de-transparencia/, /vinculacion/. Quitado «Eventos» del pie.
- **Formulario** → Firestore `solicitudes` por REST (sin SDK), con trampa, tiempo mínimo y reglas que validan campos/tamaños; nadie de afuera puede leer. Panel → pestaña **Solicitudes** (lista por estado, detalle, responder por correo/WhatsApp, atendida/spam). Queda una solicitud «PRUEBA Braindy (ignorar)».
- **Producción desplegada** (`npm run deploy`) en quimiolab-web.web.app: canonical www.quimiolab.com, `index, follow`, GTM. Falta conectar dominios y DNS: pasos exactos en `docs/LANZAMIENTO.md` (cuidado con el correo: Microsoft 365 en quimiolab.com; cPanel en quimiolab.com.co).
- El Archivo de Internet (429) y Common Crawl (504) no respondieron para el historial del Webflow; queda pendiente refinar.

## Decisiones tomadas
- 2026-09-28: Astro + Firebase; catálogo sin pagos; sin CMS (Braindy publica); GA4/GTM + Meta + WhatsApp; código en Drive.
- 2026-09-30: rutas: conservar `/producto/{slug}/`, posts a `/blog/`; plantillas directo en Astro (sin HTML aprobable). Plugin con backdoor desactivado. Medición: reutilizar GTM-PHGTFJG, la GA4 con historial (G-MXQPSS996H o G-HHFRJLTQWH) y el píxel 1194049767926479 del Webflow viejo.
- 2026-10-07: el cliente sí edita contenido (home, nosotros, contáctenos) con el editor in situ sobre Firestore; el catálogo, blog y líneas siguen saliendo del export/CMS (Braindy publica).

## Pendientes (numerados, continúan los del plan)
9. Mover `quimiolab-wp-export-2026-09-30.json`, `images_manifest.txt` y el CSV de Fluent Forms de Descargas a `web\export\` y `web\linea-base\`.
10. Descargar las imágenes del manifiesto en el PC (script `download_images.py`), con prioridad las 
    de `uploads-ssl.webflow.com`.
11. Conseguir acceso a Google Analytics, Tag Manager (GTM-PHGTFJG) y Google Ads (378194507) de Quimiolab; decidir cuál de las dos GA4 se conserva y agregar su etiqueta al contenedor.
12. Search Console de `quimiolab.com.co`: confirmar si existe propiedad y quién es propietario (sin analítica es probable que tampoco haya Search Console).
13. Revisión de archivos del servidor (hosting) por el backdoor; borrar el plugin tras respaldo.
14. Los 3 registros sanitarios INVIMA: confirmar con Quimiolab si hay QR impresos apuntando a esas URLs.
15. Descripciones largas de producto: solo 22 de 521; decidir si se redactan (Braindy) o se toman de los PDF/fichas de los aliados.
16. Correr el proyecto en el PC (`npm.cmd install` + `npm.cmd run dev` en `Quimiolab - Agent\web`) y revisar visualmente con imágenes reales (en el contenedor no cargan: egress bloqueado).
17. Páginas pendientes: `/politica-de-datos/`, `/linea-de-transparencia/`, `/vinculacion/`, `/trabaja-con-nosotros/`, `/eventos/` (contenido del Webflow viejo en el consolidado).
18. Fase E (imágenes), Fase F (Cloud Function `formulario` + `firestore.rules` + Secret Manager), proyecto Firebase `quimiolab-web` y canal de vista previa.
19. Reemplazar datos de relleno: WhatsApp, horario, certificación ISO, año de fundación (1996 vs 1992).
20. Editor in situ: configurar Firebase (Auth Google, Firestore, app web, reglas), confirmar el correo de «Lady», avisar al equipo de Quimiolab cómo entrar; fase 2 si piden plantillas de secciones nuevas o fotos en Storage.

### 2026-10-15 — DNS .com.co, robots para IA y llms-full
- ColombiaHosting (cPanel): apex A → 199.36.158.100, `www` CNAME → quimiolab-web.web.app, TXT hosting-site; correo .com.co intacto (`mail` A 190.8.176.146, MX y SRV a mail.quimiolab.com.co). Respaldo en `docs/dns-respaldo-quimiolab.com.co.txt`. El correo Outlook de quimiolab.com no se tocó (MX, SPF, autodiscover verificados).
- robots.txt: un solo grupo con buscadores y rastreadores de IA (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended…) que repite las exclusiones (/admin/, /buscar/, /sistema/, /api/).
- `/llms.txt` ampliado y nuevo `/llms-full.txt` (cada equipo, producto y artículo con su resumen). Organization JSON-LD con descripción, SD Biosensor como matriz, contactPoint, sameAs y knowsAbout.

### 2026-10-15 — Search Console y Analytics
- Search Console (cuenta nicolas@braindy.co): propiedades de dominio `quimiolab.com` y `quimiolab.com.co` verificadas por TXT (GoDaddy y ColombiaHosting). Sitemap `https://www.quimiolab.com/sitemap-index.xml` enviado; `/sitemap.xml` y `/sitemap_index.xml` redirigen a él. Cambio de dirección quimiolab.com.co → quimiolab.com confirmado el 15-oct (validación 301 OK), tras emitir Firebase el certificado del .com.co.
- Analytics: el contenedor GTM-PHGTFJG solo trae conversiones de Google Ads (AW-378194507), así que la GA4 no recibía nada. Se carga directo `G-MXQPSS996H` (la que tenía el Webflow; `G-HHFRJLTQWH` responde 404, ya no existe), bajo el mismo Consent Mode v2. Verificado: page_view llega a analytics.google.com/g/collect.

### 2026-10-15 — Rendimiento en celular (PageSpeed)
- Home móvil: rendimiento 65 → 91–93, accesibilidad 88 → 100 (LCP 7,8 s → ~2,8 s, FCP 3,2 s → 1,4 s, CLS 0). Ficha de producto 100, marca 99.
- Fuentes autoalojadas en `public/fuentes/` (`src/styles/fuentes.css`, solo latin; Roboto variable en un archivo) con preload y respaldos de métricas ajustadas (sin salto al cambiar la fuente). Fuera Google Fonts.
- Fondo del hero con `srcset` WebP 640–1920 y `sizes="50vw"` (va desenfocado al 50 %) y `fetchpriority="high"`; `EdImg` acepta srcset/sizes y los omite si el cliente cambió la foto.
- GTM y GA4 se piden tras la primera interacción o 3,5 s después de `load` (los eventos se encolan antes).
- Logos de aliados y fotos de líneas en WebP (`logoMarca` devuelve .webp; los PNG/JPG originales se conservan).
- Accesibilidad: `--action` en claro pasa a `--azul-600` #0074A8 (texto AA; `--azul-500` sigue siendo el del logo para fondos/decoración); puntos del carrusel como `radiogroup` sin `aria-selected`; slides sin aria-label distinto al texto visible.

### 2026-10-16 — Firma de correo y tarjeta virtual del equipo
- `/admin/firmas/` y `/admin/tarjeta/` (noindex, también bloqueadas en robots): HTML autónomos de la skill `firma-y-tarjeta-virtual` con marca Quimiolab (logo navy/blanco, acento #0097D6, PBX, dirección, lema = tagline, vCard con razón social). Se regeneran con `node scripts/firmas_tarjeta.mjs`. Datos en el navegador de cada persona + copia `.quimiolab.json`; sin Firebase.
- Botones **Firmas** y **Tarjeta virtual** en la cabecera del panel `/admin/`. Guía para el equipo: `docs/firmas-y-tarjeta.md`.
- Pendiente con el cliente: aviso legal oficial (hoy uno genérico) y probar la firma pegada en Outlook de escritorio.

### 2026-10-16 — Firma y tarjeta con el sistema visual de Quimiolab
- `scripts/firmas_tarjeta/` (CSS, cuerpo de cada página y fragmentos JS; `marca.mjs` los aplica) sobre los originales de la skill. Mismos id que la plantilla, así la lógica original sigue igual.
- Tarjeta: motor con capas nuevas `degradado`, `orbe`, `patron` e imágenes con `tinte`; plantilla con estilos **Quimiolab 2026** (degradado navy 35°, 2 orbes, patrón al 14 %, Q-lupa al 10 %), **Claro** (blanco → hielo, panel navy, patrón al 7 %) y **Plano**; endoso SD Biosensor bajo el logo; Poppins 700 −0,025em en el nombre, Roboto en el resto, «ESCANÉAME» como eyebrow; acentos del manual (azul, brillante, teal, verde, amarillo; texto del botón navy si el acento es claro).
- Firma: **banda de marca** como imagen PNG (degradado, orbe, patrón, frase y endoso) arriba o abajo —Outlook no dibuja degradados—, acentos del manual, tipografía Arial (segura, por defecto) o Poppins/Roboto (aviso: en Outlook de escritorio sin las fuentes instaladas puede verse otra letra).
- Panel por pasos (1 persona/datos, 2 estilo) con elegir-con-un-clic, «Aplicar todo» y lo avanzado plegado en «Más ajustes»; vista previa fija a la derecha; cabecera de marca. Revisado en 1366 y 390 sin scroll horizontal; PNG de la tarjeta exporta a 2480 × 4600.

### 2026-10-16 — Registro INVIMA solo donde existe
- Daniela (vía César/un cliente): la ficha de **STANDARD M10 CT/NG** decía «Registro sanitario INVIMA» y según la matriz aún no lo tiene. La frase estaba fija en todas las fichas.
- Nuevo campo **Registro sanitario INVIMA** en el panel `/admin/` (Productos y equipos). La ficha lo muestra con el número solo si está lleno; si no, dice «Trazabilidad de lote y documentación técnica». El inicio pasa de «en todos los productos y equipos» a «vigente, indicado en cada ficha»; llms.txt ya no afirma INVIMA en general (llms-full lo incluye por producto cuando existe).
- Pendiente con Quimiolab: cargar en el panel los números de registro de la matriz.

### 2026-10-16 — Registros sanitarios (QR): 6 de 6
- Faltaba **serial M05N10BAC0002** (GlucoNavii, publicado en el WordPress el 15-oct después de la importación). Importado; las 6 páginas de registro responden 200 en www.quimiolab.com y por quimiolab.com.co (lo que abren los QR).
- `scripts/importar_paginas_wp.mjs` acepta `WP_IP=190.8.176.146` para leer el WordPress viejo, porque el dominio .com.co ya apunta a Firebase. Lo que se publique de ahora en adelante en el WordPress **no** llega solo al sitio: hay que importarlo (o crear el registro en el panel cuando exista esa opción).

### 2026-10-19 — Ajustes de Danilo (vía Daniela)
- **B·R·A·H·M·S KRYPTOR GOLD** retirado (no lo tienen ni tendrán): lista `RETIRADOS` en `src/lib/data.ts` y su URL redirige 301 a /marcas/thermo-fisher/.
- **GenMark**: la marca que representan es **GENMARK Sağlık Ürünleri** (Turquía), no GenMark Dx (Roche); logo nuevo tomado del WordPress (`genmark-logo-nuevo.jpg`, sep-2025). Ojo: la descripción de la marca aún habla de diagnóstico molecular multiplexado (texto de GenMark Dx): confirmar con ellos.
- **ABclonal**: logo oficial (del WordPress, `logo-abcclonal.jpg`); antes salía solo el nombre.
- Pendiente a futuro: agregar Genematrix, Lituo y otras marcas en revisión.

### 2026-10-19 — Hero: abre con Quimiolab (pedido de Leidy en la reunión del 16-oct)
- La doctora vio que el carrusel arrancaba con el Helios (verde AESKU). Ahora la primera diapositiva es **Quimiolab**: Q-lupa blanca con el logo blanco dentro del círculo y ficha «Una empresa de SD Biosensor» → /nosotros/; luego los 5 equipos. Dura 8 s la primera vez (la entrada del hero tarda ~5 s). Rotación sin JS ajustada a 6 diapositivas.
- Sin cifras en el hero (la doctora pidió no poner «26 marcas»): «Marcas líderes en diagnóstico…» y «Ver todos los equipos». La sección de cifras más abajo sigue con el conteo automático.
- Se descartó la foto de Dani/Danilo que se mencionó: Nicolas prefirió algo genérico de Quimiolab.

### 2026-10-19 — Franja azul superior en celular
- En 390 px el teléfono y el correo se partían en dos líneas con mucho aire (85 px de alto). Ahora van en una sola línea centrada (32 px), sin la palabra «PBX» en celular. Los enlaces secundarios (Trabaja con nosotros, Línea de Transparencia, Vinculación) se ocultan hasta 1024 px —están en el pie— para que en tablet tampoco se parta (36 px en 768, 1100 y 1366).

### 2026-10-19 — Swipe en el carrusel del hero
- El carrusel solo cambiaba con los puntos. Ahora se desliza con el dedo (o arrastrando con el mouse): >40 px en horizontal pasa a la siguiente/anterior y reinicia el autoplay; si hubo deslizamiento no se abre la ficha. `touch-action: pan-y` deja el scroll vertical de la página intacto.

### 2026-10-22 — Search Console: 404, noindex y sin indexar
- **404 (60 URLs, rastreadas antes del lanzamiento)**: 38 ya respondían bien. Las 22 restantes eran fichas viejas del Webflow en `/categorias/<producto>` + `/politicas` + un artículo (variante Mu SARS-CoV-2). Redirecciones 301 a su `/producto/…` equivalente (Triage y Sofia, que no están en el catálogo → /marcas/quidel/; `/politicas` → /politica-de-datos/; el artículo → /blog/) y comodín `/categorias/**` → /productos/. Con y sin barra final. Mapa completo: 798/798 sin rotas.
- **noindex (1)**: es `/buscar/`, intencional (resultados de búsqueda interna).
- **Rastreada sin indexar (16)**: home, fichas y paginación del blog rastreadas el 16–17 oct; responden 200, canonical propio e indexables: es la espera normal tras la migración.
- **Página con redirección (8)**: URLs viejas que redirigen; esperado.

### 2026-10-23 — Correcciones de Dani (WhatsApp)
- **Hero**: entra el **STANDARD M10** de SD Biosensor (casa matriz) como primer equipo, después de la diapositiva de Quimiolab. Packshot `public/img/equipos/m10.webp` recortado (fondo blanco quitado por relleno desde los bordes) de la foto del catálogo. Rotación sin JS ajustada a 7 diapositivas.
- **KRYPTOR compact PLUS**: descripción nueva enviada por Quimiolab, publicada en Firestore `cms` (mismo formato que el panel, con su versión en `cms_versiones`) para que el cliente la vea y edite desde /admin/. La meta descripción ya no repite el nombre cuando el texto trae ™/®.
- «Que se note que somos filial de SD» arriba: ya está (endoso arriba a la derecha); Dani lo confirmó.

### 2026-10-26 — Tarjetas virtuales del equipo de Marketing y Comercial
- Brief de Daniela («Tarjetas Marketing y Comercial»): 15 personas desde su matriz Excel. Se generaron con /admin/tarjeta/ (estilo sin foto) los PNG y .vcf de cada una, más un `.quimiolab.json` para «Abrir una copia». Los datos del equipo **no** van al repo ni a la página pública: se entregan en ZIP.
- Plantilla de la tarjeta: los nombres largos achican la letra (33 → 26 px) y, si aún no caben, pasan a dos líneas y bajan el resto; antes se montaban sobre el cargo. Al cambiar de persona se rehace la plantilla (salvo diseño libre).
- (tarde) Fotos del equipo: Daniela asignó 7 en la página «¿Quién es quién?» (artifact) y mandó 8 por WhatsApp. Tarjetas «Con foto» de las 15 (la tarjeta con foto pasó a 1200 px de alto para que el botón no toque el borde) y firmas de correo «Con foto y QR» de las 15, generadas con /admin/firmas/ y entregadas como «Firmas del equipo.html» (botón Copiar firma por persona). Las imágenes van incrustadas en la firma: falta la prueba real en Outlook de Quimiolab.
- (noche) Equipo en Firebase: colección Firestore `equipo` (un documento por persona con foto JPEG 480 px; solo ADMINS leen/escriben, regla en firestore.rules). Las herramientas pasan a src/admin/herramientas/*.html (generadas) envueltas por src/pages/admin/{tarjeta,firmas}/index.astro, que cargan src/admin/equipo.ts: barra «Entrar» con el mismo ingreso del panel; la tarjeta toma el equipo de Firestore y sube cada cambio, la firma trae un selector «Persona del equipo». Se subieron las 15 personas de Marketing y Comercial. Requiere desplegar reglas + hosting.
- Publicado (2026-10-26, noche): reglas de Firestore con la colección `equipo` y hosting con /admin/tarjeta/ y /admin/firmas/ sincronizadas en vivo (probado en local con nicolas@braindy.co: 15 personas en las dos).

### 2026-10-26 — «Mi firma y mi tarjeta» (fase 1 de la auditoría UX)
- Nueva pantalla única /admin/mi-kit/ (atajo /mi-kit): la persona entra con su correo, se reconoce por su ficha en Firestore «equipo» y obtiene su tarjeta (Descargar · Guardar contacto) y su firma (Copiar · pasos para Outlook/Gmail). «Corregir mis datos» (nombre, cargo, celular, foto) guarda en Firestore y cambia las dos piezas. Diseño de marca fijo: sin estilos, patrones, colores, sliders, edición libre ni archivos de copia.
- El dibujo lo siguen haciendo /admin/tarjeta/ y /admin/firmas/ (iframes invisibles con ?embed, src/admin/kit.ts); las tres páginas comparten la sesión de Firebase con el panel (app «admin»). En el panel, los botones Firmas/Tarjeta pasan a uno solo: «Firma y tarjeta».
- Celular (375 px): documento 3.022/3.646 px → 1.906 px; «Descargar» a 1.246 px (antes 2.729) y «Copiar» a 1.724 (antes 3.040); la firma se escala al ancho, sin scroll lateral.
- Siguen: fase 2 (acceso para todo el equipo, cada quien su ficha), fase 3 (pestaña Equipo en /admin/ y redirigir las herramientas viejas), fase 4 (imágenes de la firma alojadas en el sitio y prueba en Outlook/Gmail).
- Tarjeta virtual rediseñada tras la auditoría gráfica (scripts/firmas_tarjeta/tarjeta.plantilla.js): formato 9:16 (620 × 1102, descarga ×4) para estados de WhatsApp; tamaños pensados para leerse a ~300 px (nombre 40, cargo 24, contacto 26); panel blanco más bajo con una sola curva (sin la esquina de acento) y foto más grande; contacto alineado a la izquierda con ícono en círculo de acento; un solo recurso de fondo (degradado + patrón 12 %, sin orbes ni Q-lupa); QR 36 % del ancho con vCard liviana (nombre, cargo, celular, correo, web; el .vcf sigue completo); «quimiolab.com» como texto al pie (antes parecía botón); nombre en mayúsculas y minúsculas por defecto.
- WhatsApp: el celular de la tarjeta, la firma y la ficha usa el ícono de WhatsApp que entregó Nicolas (calcado en scripts/firmas_tarjeta/whatsapp.svg) y en la firma enlaza a wa.me.
- Firma de correo rediseñada tras la auditoría (src/admin/kit.ts → htmlFirma): un solo bloque de 480 px y ~175 px de alto (antes 520 × 334), foto redonda con aro azul horneada en PNG, nombre 17 px, datos 13 px en dos filas (WhatsApp + PBX, correo, web), logo pequeño con placa blanca (se ve en modo oscuro) y «Una empresa de SD Biosensor» como texto. Sin QR, banda, frase ni «Quimiolab» repetido. 6 imágenes alojadas en quimiolab.com/firma/ (antes 8 incrustadas, 224 KB → 3 KB de HTML), todas con texto alternativo. Logo e íconos los genera scripts/firmas_tarjeta.mjs (public/firma/); las fotos, scripts/fotos_firma.mjs en el prebuild (lee «equipo» con la sesión de firebase-tools; public/firma/fotos/ no se versiona). Si una foto cambió y aún no se publica, la firma la lleva incrustada hasta el siguiente deploy.

### 2026-10-27 — Referencias GenMark (geneMAP™) con registro sanitario
- Correo de Eduardo Wagner (reenviado por Daniela): 34 referencias geneMAP con registro que deben estar en la web. Se publican por el panel (Firestore `cms`, tipo catalogo, con versión en `cms_versiones`), así el cliente las puede editar en /admin/.
- 18 fichas existentes: nombre corregido (geneMAP™, sin «RUO» ni «TM» pegado) y descripción con tabla Referencia · Presentación registrada. 16 fichas nuevas (BRCA1&2, celíaca, HLA-B*57:01, HLA-B*51, JAK2 exón 12, BCR-ABL1 p190 y p230, RUNX1-RUNX1T1, TCF3/PBX1, MLL-AF4, TEL-AML1, CBFB-MYH11, MGMT, WT1, panel de trombofilia de 4 mutaciones, MTB/MDR) con resumen corto.
- Ocultas las 2 fichas del WordPress que juntaban dos productos; su URL redirige (301) al producto correcto (redirects.csv). La ficha «Kits de detección de translocaciones» se conserva.
- Datos y script en el scratchpad de la sesión (genmark/datos.mjs, publicar.mjs). Falta: números de registro INVIMA (con ellos la ficha muestra «Registro sanitario INVIMA …») y corregir la presentación de la marca (habla de GenMark Diagnostics/ePlex de California; geneMAP es de GenMark Sağlık, Estambul).

### 2026-10-27 — Firma de correo con el diseño de la tarjeta
- `/admin/mi-kit/`: la firma pasa a 500 px con franja blanca (logo + «Una empresa de SD Biosensor», `public/firma/marca.png`) y bloque navy (foto, nombre, cargo, íconos en círculo azul `public/firma/i-*.png`, QR en placa blanca). Piezas fijas: `node scripts/firma_piezas.mjs` (con `npm run dev`).
- Todo enlazado: WhatsApp (wa.me), fijo (tel:), correo (mailto:), dirección (Google Maps), web.
- QR con vCard (UTF-8, `src/admin/firma-qr.mjs`), horneado por persona en `public/firma/qr/` por `scripts/fotos_firma.mjs`; si aún no está publicado se incrusta. El QR de la tarjeta en mi-kit también quedó en UTF-8 (tildes bien).
- Outlook de escritorio no pinta el degradado ni las esquinas redondas: ve navy plano y esquinas rectas.

### 2026-12-01 — Referencias SD nuevas y temporada Navidad en la firma
- Pedido de Eduardo (Braindy App `5usldoHhggHYov4KASb9`): fichas `/producto/m10-mtb-rif-inh/`, `/producto/m10-hr-hpv/` y `/producto/biosonicator/` (equipo). Van en `src/data/catalogo-2026.json` (se suma al export en `lib/data.ts`; así `npm run data` no las borra). Fotos provisionales en `public/media/<slug>.webp`: reemplazar con el mismo nombre cuando lleguen las HD de la central. Entregadas en Braindy App (v2, por aprobar).
- `/admin/mi-kit/`: selector «Temporada: Normal · Navidad» sobre la firma. Solo cambia la cabecera (imagen absoluta `https://www.quimiolab.com/firma/cabecera-<temporada>.png`, 500 px); foto, datos y QR igual. Por defecto según fecha (Navidad 1-dic a 6-ene); la elección se guarda en `localStorage` (`kit-temporada`).
- Cabeceras con el lockup oficial SD BIOSENSOR | Quimiolab (`scripts/firmas_tarjeta/lockup-grupo-*.png`), dibujadas a 2x por `scripts/firma_temporadas.mjs`. La cabecera normal reemplaza el antiguo «Quimiolab, una empresa de SD Biosensor». Para otra temporada: su PNG en el script + una entrada en `TEMPORADAS` (`src/admin/kit.ts`).
- Pendiente: la tarjeta virtual sigue con el endoso «Una empresa de SD Biosensor»; probar la firma pegada en Outlook web y Gmail.

### 2026-12-11 — Firma clara de Felipe en «Mi firma y mi tarjeta»
- Pedido de Felipe (vía Daniela, WhatsApp): firma clara con **SD BIOSENSOR más pequeño | Quimiolab al lado y más pequeño que SD**, y **foto más grande**.
- `src/admin/kit.ts → htmlFirma`: firma blanca de 600 px (antes 500), foto 100 px, nombre navy, datos en dos columnas con íconos de trazo azul SD (`public/firma/c-*.png`), QR con «Guardar contacto». Arreglado el enlace de WhatsApp (`/\D/g`; antes fallaba si el celular tenía espacios).
- Piezas: `scripts/firma_clara.mjs` (lockup rearmado desde el oficial: `lockup-firma.png` y `-blanco.png`, íconos) y `scripts/firma_temporadas.mjs` (nueva `cabecera-navidad-clara.png`, 598 px; `SOLO=clara` para dibujar solo esa).
- Las imágenes de la firma anterior (cabecera-normal/-navidad, i-*.png) se conservan: hay firmas ya pegadas que las usan.
- Publicado en producción. Pendiente: que cada persona vuelva a copiar y pegar su firma; probarla en Outlook y Gmail.

## 2026-12-11 — Braindy App entra al panel y a la firma sin pedir correo; video para Daniela
- `public/braindy-bridge.js` (v3) + `src/editor/ingreso.ts` (`aceptarBraindy`, `pedirCorreo`): dentro del visor de Braindy App el panel `/admin/` y `/admin/mi-kit/` entran con la sesión de Braindy (token propio); si en 4,5 s no llega, piden el correo como siempre. Botón **Panel** en la barra del editor (`?edit`).
- Ícono del botón Panel a 16 px (`.ql-ed-btn svg`), commit hecho; **falta desplegar**.
- Video «Tu firma de correo, desde Braindy App» (1:35, voz Valentina Santos/Magnific): capturas de Braindy App en Chrome con el nombre cambiado a «Daniela» + `node scripts/video/capturas_mi_kit.mjs <carpeta>/raw` (modo demo, servidor `dev-editor-demo` 4322) → `node scripts/video/escenas_firma_braindy.mjs <carpeta>` → `node <skill video-tutorial-web>/scripts/montar.mjs <carpeta>`; versión WhatsApp con ffmpeg a 720p CRF 24 (~10 MB).
- (mismo día) «Mi firma y mi tarjeta» ahora gestiona el equipo (la pantalla solo abre para ADMINS): **+ Agregar persona** (nombre, cargo, correo, celular, foto; avisa si el correo ya existe), **Corregir sus datos** de cualquiera (ahora con correo), **Archivar / Restaurar** (campo `archivada` en `equipo`, nunca se borra; no te puedes archivar a ti misma) y «Ver archivadas». Las archivadas no salen en /admin/tarjeta/ ni /admin/firmas/. Reglas de Firestore y sitio desplegados (incluye el ícono del botón Panel).
