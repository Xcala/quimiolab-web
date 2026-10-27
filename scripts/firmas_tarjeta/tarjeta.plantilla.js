  /* ── marca Quimiolab ──────────────────────────────────────────────── */
  var MARCA = { navy: "#001A4D", navy2: "#002468", navy3: "#003087", azul: "#0097D6",
                brillante: "#00CDF4", hielo: "#E0F4FB", gris: "#4A5878" };

  function rgba(hex, a) {
    var n = parseInt(String(hex).slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  // tinta legible sobre un color (navy sobre acentos claros como el amarillo, blanco sobre el resto)
  function tintaSobre(hex) {
    var n = parseInt(String(hex).slice(1), 16);
    var l = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] > 0.4 ? MARCA.navy : "#FFFFFF";
  }
  // imagen teñida de un color conservando su transparencia (patrones, Q-lupa, endoso); se guarda en caché
  function tenida(img, color, ancho) {
    if (!img || !img.complete || !img.naturalWidth) return null;
    var w = Math.max(1, Math.round(ancho || img.naturalWidth));
    var h = Math.max(1, Math.round(w * img.naturalHeight / img.naturalWidth));
    var cache = img.__tintes || (img.__tintes = {}), clave = color + "|" + w;
    if (cache[clave]) return cache[clave];
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    var cc = cv.getContext("2d");
    cc.drawImage(img, 0, 0, w, h);
    cc.globalCompositeOperation = "source-in"; cc.fillStyle = color; cc.fillRect(0, 0, w, h);
    return (cache[clave] = cv);
  }

  /* ── plantilla institucional ──────────────────────────────────────── */
  var n = 0;
  function id() { return "e" + (++n) + "_" + Math.random().toString(36).slice(2, 6); }

  // Formato 9:16 (estados e historias de WhatsApp): 620 × 1102 unidades; la descarga sale ×4.
  // Tamaños pensados para leerse a ~300 px de ancho (como se ve en un chat): nada importante por debajo de 24 unidades.
  // visual: «marca» (degradado navy y un patrón), «claro» (blanco → hielo con panel navy) o «clasico» (plano)
  function plantilla(m, aj, estilo) {
    var W = 620, H = 1102, M = 44;                       // M: margen lateral
    var visual = aj.visual || "marca", marca = visual !== "clasico", inv = visual === "claro";
    var base = marca ? MARCA.navy : aj.color;
    var acento = aj.acento || ORANGE, sobreAcento = tintaSobre(acento);
    var tapa = inv ? base : "#FFFFFF";
    var tinta = inv ? base : "#FFFFFF";
    var suave = inv ? MARCA.gris : "rgba(255,255,255,.78)";
    var past = inv ? rgba(base, 0.06) : (marca ? "rgba(255,255,255,.10)" : aclarar(base, 0.11));
    var bordePast = inv ? rgba(base, 0.14) : (marca ? "rgba(255,255,255,.25)" : null);
    var F = aj.fuente, conFoto = estilo === "foto";
    var altoTapa = conFoto ? 272 : 200;                  // panel blanco: ~25 % del alto con foto
    var capas = [];
    function agregar(el) { el.id = id(); capas.push(el); return el; }
    var degradadoNavy = [MARCA.navy, MARCA.navy2, MARCA.navy3], paradas = [0, 0.52, 1];
    var medidor = document.createElement("canvas").getContext("2d");
    var ancho = function (t, peso, tam, fam) { medidor.font = peso + " " + tam + "px " + fam; return medidor.measureText(t).width; };
    var POPPINS = "PoppinsQL, Poppins, Arial, sans-serif", ROBOTO = "RobotoQL, Roboto, Arial, sans-serif";

    // fondo: degradado y un solo patrón (sin orbes ni Q-lupa detrás del contenido)
    if (inv) agregar({ tipo: "degradado", nombre: "Fondo claro", x: 0, y: 0, w: W, h: H, radio: 34,
                       colores: ["#FFFFFF", MARCA.hielo], angulo: 180 });
    else if (marca) agregar({ tipo: "degradado", nombre: "Fondo degradado", x: 0, y: 0, w: W, h: H, radio: 34,
                              colores: degradadoNavy, paradas: paradas, angulo: 35 });
    else agregar({ tipo: "rect", nombre: "Fondo", x: 0, y: 0, w: W, h: H, radio: 34, relleno: base });
    if (marca && aj.patron && aj.patron !== "ninguno") {
      agregar({ tipo: "patron", nombre: "Patrón", src: "patron_" + aj.patron, x: 0, y: 0, w: W, h: H, radio: 34,
                color: inv ? MARCA.azul : "#FFFFFF", opacidad: inv ? 0.06 : 0.12, tamano: 240 });
    }

    // panel superior con una sola curva de marca
    if (inv) agregar({ tipo: "degradado", nombre: "Panel superior", x: 0, y: 0, w: W, h: altoTapa,
                       radios: { tl: 34, tr: 34, br: 96, bl: 0 }, colores: degradadoNavy, paradas: paradas, angulo: 35 });
    else agregar({ tipo: "rect", nombre: "Panel superior", x: 0, y: 0, w: W, h: altoTapa,
                   radios: { tl: 34, tr: 34, br: 96, bl: 0 }, relleno: tapa });

    // logo y endoso «Una empresa de SD Biosensor» (obligatorio en piezas de Quimiolab)
    var lw = W * 0.46 * (aj.logo / 100);
    var lh = lw * (aj.logoAlto || (104.09 / 634.43));
    var fuenteLogo = aj.logoPropio ? "logoPropio" : (inv ? "logoBlanco" : "logo");
    var yLogo = conFoto ? 44 : (altoTapa - lh - 46) / 2;
    agregar({ tipo: "imagen", nombre: "Logo", src: fuenteLogo, x: (W - lw) / 2, y: yLogo, w: lw, h: lh });
    if (aj.endoso !== false && !aj.logoPropio) {
      var yE = yLogo + lh + 14, colE = inv ? "rgba(255,255,255,.82)" : MARCA.gris, anchoSD = 150;
      agregar({ tipo: "texto", nombre: "Endoso", texto: "UNA EMPRESA DE", familia: "texto", x: W * 0.2, y: yE,
                w: W * 0.6, h: 16, tamano: 12.5, peso: 700, espaciado: 0.22, color: colE, alineado: "centro" });
      agregar({ tipo: "imagen", nombre: "SD Biosensor", src: "sd", tinte: inv ? "#FFFFFF" : MARCA.navy,
                x: (W - anchoSD) / 2, y: yE + 19, w: anchoSD, h: anchoSD * (38.24 / 355.09) });
    }

    // foto: centrada sobre el borde del panel
    var zona = altoTapa;
    if (conFoto) {
      var r = 90 * (aj.foto / 100), aro = 7;
      agregar({ tipo: "imagen", nombre: "Foto", src: "foto", forma: "circulo",
                x: W / 2 - r - aro, y: altoTapa - r - aro, w: (r + aro) * 2, h: (r + aro) * 2,
                aro: acento, aroGrosor: 6, aroFondo: inv ? MARCA.navy2 : tapa });
      zona = altoTapa + r + aro;
    }

    // ── medidas del bloque de contenido (para centrarlo en el espacio libre) ──
    var mayus = aj.caso === "mayus";
    var textoNombre = mayus ? String(m.nombre).toUpperCase() : String(m.nombre);
    var espNombre = mayus ? 0.04 : -0.025;
    var anchoNombre = W - M * 2;
    var tamNombre = 40 * F, lineasNombre = 1;
    var mideN = function (t) { return ancho(textoNombre, 700, t, POPPINS) * (1 + espNombre * 0.5) * 1.02; };
    while (tamNombre > 31 * F && mideN(tamNombre) > anchoNombre) tamNombre -= 0.5;
    if (mideN(tamNombre) > anchoNombre) { tamNombre = 34 * F; lineasNombre = 2; }
    var altoNombre = tamNombre * 1.15 * lineasNombre;
    var tamCargo = 24 * F;
    var lineasCargo = m.cargo && ancho(String(m.cargo), 400, tamCargo, ROBOTO) > W - M * 2 ? 2 : 1;
    var altoCargo = m.cargo ? tamCargo * 1.3 * lineasCargo : 0;
    var datos = [["cel", m.cel, "telefono"], ["correo", m.correo, "correo"]].filter(function (p) { return p[1]; });
    var altoFila = 60, sepFila = 12;
    var altoFilas = datos.length ? datos.length * altoFila + (datos.length - 1) * sepFila : 0;
    var ladoQR = W * 0.36 * (aj.qr / 100), pad = 16, caja = ladoQR + pad * 2;
    var tamApoyo = 18 * F;
    var alto = altoNombre + 12 + 4 + 12 + altoCargo + 32 + altoFilas + (altoFilas ? 32 : 0) + caja + 12 + tamApoyo * 1.3;
    var pie = H - 40;                                   // base de «quimiolab.com»
    var libre = pie - 64 - zona;
    var y = zona + Math.max(28, (libre - alto) / 2);

    // nombre (mayúsculas y minúsculas, hasta dos líneas) y cargo
    agregar({ tipo: "texto", nombre: "Nombre", campo: "nombre", texto: m.nombre, familia: "display",
              caso: aj.caso, x: M, y: y, w: anchoNombre, h: altoNombre, espaciado: espNombre,
              tamano: tamNombre, peso: 700, color: tinta, alineado: "centro", interlineado: 1.15 });
    y += altoNombre + 12;
    agregar({ tipo: "linea", nombre: "Raya", x: W / 2 - 22, y: y, w: 44, h: 4, trazo: acento, grosor: 4, punta: "round" });
    y += 4 + 12;
    if (m.cargo) {
      agregar({ tipo: "texto", nombre: "Cargo", campo: "cargo", texto: m.cargo, familia: "texto",
                x: M, y: y, w: W - M * 2, h: altoCargo, tamano: tamCargo, peso: 400,
                color: suave, alineado: "centro", interlineado: 1.3 });
      y += altoCargo;
    }
    y += 32;

    // contacto: ícono en círculo de acento + texto alineado a la izquierda (un solo eje de lectura)
    var anchoP = W - M * 2, xP = M, circulo = 44;
    datos.forEach(function (par) {
      var xT = xP + 8 + circulo + 16, anchoT = anchoP - (xT - xP) - 20;
      var tamP = 26 * F, mideP = ancho(String(par[1]), 500, tamP, ROBOTO);
      if (mideP > anchoT) tamP = Math.max(19, tamP * anchoT / mideP);
      agregar({ tipo: "rect", nombre: "Pastilla " + par[0], x: xP, y: y, w: anchoP, h: altoFila,
                radio: altoFila / 2, relleno: past, trazo: bordePast, grosor: bordePast ? 1.5 : 0 });
      agregar({ tipo: "elipse", nombre: "Círculo " + par[0], x: xP + 8, y: y + (altoFila - circulo) / 2, w: circulo, h: circulo, relleno: acento });
      agregar({ tipo: "imagen", nombre: "Icono " + par[0], src: par[2] + (sobreAcento === "#FFFFFF" ? "" : "Oscuro"),
                x: xP + 8 + (circulo - 22) / 2, y: y + (altoFila - 22) / 2, w: 22, h: 22 });
      agregar({ tipo: "texto", nombre: "Texto " + par[0], campo: par[0], texto: par[1], familia: "texto",
                x: xT, y: y + altoFila / 2 - tamP * 0.52, w: anchoT, h: tamP * 1.3,
                tamano: tamP, peso: 500, color: tinta });
      y += altoFila + sepFila;
    });
    if (datos.length) y += 32 - sepFila;

    // QR (contacto liviano) y su indicación
    var xQ = (W - caja) / 2;
    agregar({ tipo: "rect", nombre: "Tarjeta QR", x: xQ, y: y, w: caja, h: caja, radio: 18, relleno: "#FFFFFF" });
    agregar({ tipo: "qr", nombre: "Código QR", x: xQ + pad, y: y + pad, w: ladoQR, h: ladoQR, relleno: MARCA.navy });
    agregar({ tipo: "esquineros", nombre: "Esquineros", x: xQ + 7, y: y + 7,
              w: caja - 14, h: caja - 14, trazo: acento === "#FFCB2B" ? MARCA.azul : acento, grosor: 3, largo: 18 });
    y += caja + 12;
    agregar({ tipo: "texto", nombre: "Escanéame", texto: "Escanéame para guardar mi contacto", familia: "texto",
              x: M, y: y, w: W - M * 2, h: tamApoyo * 1.3, tamano: tamApoyo, peso: 500,
              color: suave, alineado: "centro" });

    // pie: la web como texto (en una imagen no se puede tocar, así que no se dibuja como botón)
    agregar({ tipo: "texto", nombre: "Web", texto: "quimiolab.com", familia: "texto",
              x: M, y: pie - tamApoyo, w: W - M * 2, h: tamApoyo * 1.3, tamano: tamApoyo, peso: 700, espaciado: 0.04,
              color: inv ? MARCA.azul : "#FFFFFF", alineado: "centro" });

    return { w: W, h: H, radio: 34, capas: capas };
  }
