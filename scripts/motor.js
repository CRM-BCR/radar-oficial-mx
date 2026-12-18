// Motor del Radar de SubsidiosLatam: lee comunicados oficiales de gob.mx y los filtra con las reglas del proyecto.
// Funciona en el navegador (window.RadarMotor) y en Node (module.exports) para pruebas.
(function (root) {
  "use strict";

  const FUENTES = [
    { n: "Bienestar", url: "https://www.gob.mx/bienestar/archivo/prensa" },
    { n: "Becas Benito Juárez", url: "https://www.gob.mx/becasbenitojuarez/archivo/articulos" },
    { n: "CONAVI", url: "https://www.gob.mx/conavi/archivo/articulos" },
    { n: "Presidencia", url: "https://www.gob.mx/presidencia/archivo/prensa" },
    { n: "SEP", url: "https://www.gob.mx/sep/archivo/prensa" },
    { n: "Mujeres", url: "https://www.gob.mx/mujeres/archivo/prensa" },
    { n: "Sedatu", url: "https://www.gob.mx/sedatu/archivo/prensa" },
    { n: "STPS", url: "https://www.gob.mx/stps/archivo/prensa" },
  ];

  // ---------- reglas ----------
  const EXCLUYE = [
    ["infonavit", "INFONAVIT"], ["fovissste", "FOVISSSTE"], ["insus", "INSUS"],
    ["credito", "crédito"], ["creditos", "créditos"], ["prestamo", "préstamo"],
    ["financiamiento", "financiamiento"], ["hipoteca", "hipoteca"],
  ];
  const INCLUYE = ["beca", "pension", "apoyo", "programa", "registro", "inscripcion", "pago", "tarjeta",
    "vivienda", "mujeres", "nina", "nino", "jovenes", "adultas mayores", "adultos mayores", "convocatoria",
    "bienestar", "entrega", "calendario", "folio", "resultados", "discapacidad", "salud casa", "estudiantes",
    "rita cetina", "benito juarez", "gertrudis", "escribiendo el futuro", "construyendo el futuro", "sembrando vida",
    "conavi", "casa", "hogar", "modulos", "beneficiari", "derechohabientes", "dispersion", "deposito", "cobro", "llave mx"];
  const BENEFICIO = ["pago", "registro", "inscripcion", "entrega", "tarjeta", "calendario", "convocatoria", "folio",
    "resultados", "modulos", "beca", "pension", "vivienda", "deposito", "dispersion", "cobro", "requisitos"];
  const NO_APOYO = ["registro electronico", "contractual", "revision contractual", "premian", "concurso", "robotica", "salario minimo", "empleo formal"];
  const FUTURO = ["se realizara", "proximamente", "iniciara", "arrancara", "sera", "seran", "se entregaran",
    "se abrira", "a partir del", "a partir de", "en 2027", "para 2027", "2027,", "anuncia", "anuncio", "presentara", "prevé", "preve"];
  const ANG = {
    pago: ["pago", "deposit", "cobr", "calendario", "dispers"],
    registro: ["registr", "inscrib", "inscripcion", "convocatoria", "solicitud"],
    requisitos: ["requisito", "document", "curp", "comprobante", "credencial"],
    monto: ["$", "pesos", "monto"],
    quien: ["quien", "quienes", "beneficiari", "derechohabiente", "edad", "anos"],
    problemas: ["error", "no aparece", "rechaz", "satura", "falla", "problema", "fraude", "falso"],
    novedad: ["2027", "nuevo", "nueva", "cambia", "aumento", "anuncia"],
    consulta: ["folio", "consulta", "estatus", "resultado"],
  };
  // Programa al que pertenece cada comunicado (para no repetir el mismo programa en el top).
  const PROGRAMAS = [
    ["rita cetina", "Beca Rita Cetina"], ["benito juarez", "Becas Benito Juárez"], ["escribiendo el futuro", "Becas Benito Juárez"],
    ["gertrudis bocanegra", "Becas Benito Juárez"], ["discapacidad", "Pensión Discapacidad"], ["adultas mayores", "Pensión Adultos Mayores"],
    ["adultos mayores", "Pensión Adultos Mayores"], ["mujeres bienestar", "Pensión Mujeres Bienestar"], ["construyendo el futuro", "Jóvenes Construyendo el Futuro"],
    ["sembrando vida", "Sembrando Vida"], ["mejoramiento de vivienda", "Mejoramiento de Vivienda"], ["vivienda", "Vivienda Bienestar"], ["conavi", "Vivienda Bienestar"],
    ["salud casa", "Salud Casa por Casa"], ["tarjeta rosa", "Tarjeta Rosa"], ["programas de bienestar", "Programas de Bienestar"], ["pension", "Pensiones Bienestar"], ["beca", "Becas"],
  ];
  // Ángulos posibles según el tipo de comunicado (el orden es la preferencia).
  const ANG_TIPO = {
    Pago: ["pago", "consulta", "problemas", "quien", "monto"],
    "Registro / convocatoria": ["registro", "requisitos", "quien", "problemas"],
    Entrega: ["quien", "requisitos", "novedad", "consulta"],
    Resultados: ["consulta", "quien", "problemas"],
    Comunicado: ["novedad", "quien"],
    anunciado: ["novedad", "quien", "monto"],
  };
  const VACIAS = new Set("de la el los las del en y a para por con que se su al un una es lo como mas o sus este esta estos estas son fue ha han sobre entre hasta desde inicia inician seran sera realiza realizan anuncia presenta gobierno mexico secretaria nacional todo pais familias millones personas boletin comunicado firma mediante parte".split(" "));
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  // ---------- utilidades ----------
  const NOMBRADAS = { aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
    ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü", iexcl: "¡", iquest: "¿", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”",
    lsquo: "‘", rsquo: "’", ndash: "–", mdash: "—", hellip: "…", deg: "°", ordm: "º", ordf: "ª", quot: '"', apos: "'", amp: "&", lt: "<", gt: ">", nbsp: " " };
  const ent = s => s.replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-zA-Z]+);/g, (m, n) => NOMBRADAS[n] != null ? NOMBRADAS[n] : m);
  const strip = s => ent(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const unjs = t => t.replace(/\\n/g, "\n").replace(/\\t/g, " ").replace(/\\(["'\/])/g, "$1")
    .replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16)));
  const nz = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const has = (t, list) => list.filter(k => t.includes(k));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const bonita = d => `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
  const slug = s => nz(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

  function fechaDe(s) {
    if (!s) return null;
    let m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = nz(s).match(/(\d{1,2}) de ([a-z]+) de (\d{4})/);
    if (m && MESES.includes(m[2])) return new Date(+m[3], MESES.indexOf(m[2]), +m[1]);
    return null;
  }

  // Lee la página de archivo (prensa / artículos). Acepta la respuesta en JS o en HTML.
  function parseArchive(raw, base) {
    const html = /\\u003c|\\"/.test(raw) ? unjs(raw) : raw;
    const out = [];
    const bloques = html.match(/<article[\s\S]*?<\/article>/g) || [];
    for (const b of bloques) {
      const hrefs = [...b.matchAll(/href="([^"#]+)"/g)].map(x => x[1]).filter(h => /\/(prensa|articulos|documentos)\//.test(h));
      const h = hrefs[0];
      if (!h) continue;
      const tm = b.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/);
      const titulo = tm ? strip(tm[1]) : "";
      const dm = b.match(/(?:datetime|date)="([^"]+)"/) || [null, strip(b).match(/\d{1,2} de [a-záéíóú]+ de \d{4}/i)?.[0]];
      const fecha = fechaDe(dm && dm[1]);
      if (!titulo) continue;
      const url = new URL(h, base).toString().replace(/\?.*$/, "");
      out.push({ titulo, fecha, url });
    }
    return out;
  }

  // Lee el cuerpo de un comunicado: párrafos con texto real.
  function parseArticulo(raw) {
    const ps = (raw.match(/<p[^>]*>[\s\S]*?<\/p>/g) || []).map(strip).filter(p => p.length > 60);
    const fm = raw.match(/(?:datetime|date)="(\d{4}-\d{2}-\d{2})/);
    return { parrafos: ps.slice(0, 25), fecha: fm ? fechaDe(fm[1]) : null };
  }

  const corta = (t, n) => t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n)) + "…";
  // Párrafo principal + el que trae calendario, fechas o registro.
  function resumen(ps) {
    const xs = ps.filter(p => !/\|/.test(p.slice(0, 120)));
    if (!xs.length) return "";
    const clave = xs.slice(1).find(p => /(lunes|martes|miercoles|jueves|viernes|sabado|domingo) \d|del \d{1,2} (de [a-z]+ )?al \d|registro|requisitos|modulos|calendario/.test(nz(p)));
    return [corta(xs[0], 330), clave ? corta(clave, 330) : ""].filter(Boolean).join(" ");
  }
  const montos = t => [...new Set((t.match(/\$\s?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s?(?:mil\s)?(?:millones|mdp|pesos))?|\b(?:\d{1,3}(?:,\d{3})+|\d+ mil(?: \d{1,3})?|mil \d{1,3}|\d{3,})\s(?:millones de\s)?pesos/g) || []).map(x => x.trim()))].slice(0, 4);

  // ---------- Meta (informe opcional) ----------
  // meta = { posts:[{texto, fecha}] } ; devuelve cuántas veces se publicó un tema y en 7 días.
  function usoMeta(meta, claves, hoy) {
    if (!meta || !meta.posts || !claves.length) return null;
    let total = 0, sem = 0;
    const usados = {};
    for (const p of meta.posts) {
      const t = nz(p.texto);
      const hits = claves.filter(c => t.includes(c)).length;
      if (hits < Math.min(2, claves.length)) continue;
      total++;
      const f = p.fecha ? new Date(p.fecha) : null;
      if (f && (hoy - f) / 864e5 <= 7) sem++;
      for (const [k, ks] of Object.entries(ANG)) if (has(t, ks).length) usados[k] = (usados[k] || 0) + 1;
    }
    return { total, sem, usados, libres: Object.keys(ANG).filter(k => !usados[k]) };
  }

  // ---------- búsqueda ----------
  async function buscar(op) {
    const hoy = op.hoy || new Date();
    const dias = op.dias || 45;
    const fetchText = op.fetchText;
    const foco = nz(op.foco || "").split(/\s+/).filter(w => w.length > 2 && !VACIAS.has(w));
    const prev = op.prev || [];
    const fuentes = op.fuentes || FUENTES;
    const avisar = op.progreso || (() => {});
    const estadoFuentes = [];

    avisar(`Leyendo ${fuentes.length} fuentes oficiales…`);
    const listas = await Promise.all(fuentes.map(async f => {
      try {
        const raw = await fetchText(f.url, "js");
        const xs = parseArchive(raw, f.url).map(x => ({ ...x, fuente: f.n }));
        estadoFuentes.push({ n: f.n, ok: xs.length > 0, n_items: xs.length });
        return xs;
      } catch (e) {
        estadoFuentes.push({ n: f.n, ok: false, n_items: 0, error: String(e.message || e) });
        return [];
      }
    }));

    // únicos, dentro de la ventana de fechas
    const vistos = new Set();
    let cand = listas.flat().filter(x => {
      if (vistos.has(x.url)) return false;
      vistos.add(x.url);
      return true;
    });
    const limite = new Date(hoy.getTime() - dias * 864e5);
    const viejos = cand.filter(x => x.fecha && x.fecha < limite);
    cand = cand.filter(x => !x.fecha || x.fecha >= limite);

    // relevancia por título
    for (const c of cand) {
      const t = nz(c.titulo);
      c.inc = has(t, INCLUYE);
      c.exc = EXCLUYE.filter(([k]) => new RegExp("\\b" + k + "\\b").test(t)).map(x => x[1]);
      c.focoHits = foco.filter(w => t.includes(w)).length;
    }
    cand = cand.filter(c => c.inc.length || c.exc.length || c.focoHits);
    cand.sort((a, b) => (b.focoHits - a.focoHits) || (b.inc.length - a.inc.length) || ((b.fecha || 0) - (a.fecha || 0)));
    cand = cand.slice(0, op.max || 18);

    // abrir cada comunicado y verificar
    let hechos = 0;
    avisar(`Abriendo ${cand.length} comunicados para verificarlos…`);
    await Promise.all(cand.map(async c => {
      try {
        const a = parseArticulo(await fetchText(c.url, "html"));
        c.parrafos = a.parrafos;
        if (!c.fecha && a.fecha) c.fecha = a.fecha;
        c.abierto = a.parrafos.length > 0;
      } catch (e) { c.parrafos = []; c.abierto = false; }
      hechos++;
      avisar(`Verificando comunicados… ${hechos} de ${cand.length}`);
    }));

    const items = [];
    const temas = {};
    for (const c of cand) {
      const cuerpo = (c.parrafos || []).join(" ");
      const t = nz(c.titulo + " " + cuerpo);
      const exc = [...new Set([...c.exc, ...EXCLUYE.filter(([k]) => new RegExp("\\b" + k + "\\b").test(nz(c.titulo + " " + resumen(c.parrafos || [])))).map(x => x[1])])];
      const ben = has(t, BENEFICIO);
      const fut = has(t, FUTURO);
      const year = hoy.getFullYear();
      let estado, tipo;
      if (exc.length) { estado = "descartado"; tipo = "Fuera de las reglas (" + exc.join(", ") + ")"; }
      else if (!c.abierto) { estado = "porconfirmar"; tipo = "No se pudo abrir el comunicado"; }
      else if (c.fecha && c.fecha.getFullYear() < year && hoy - c.fecha > 20 * 864e5) { estado = "descartado"; tipo = "Comunicado de un año anterior"; }
      else if (!has(nz(c.titulo), BENEFICIO).length || has(nz(c.titulo), NO_APOYO).length) { estado = "porconfirmar"; tipo = "Noticia oficial sin trámite, pago ni registro de apoyo"; }
      else if (has(nz(c.titulo), FUTURO).length || (fut.length && !/\b\d{1,2} (de|al) [a-z]+/.test(nz(cuerpo)))) { estado = "anunciado"; tipo = "Anuncio oficial, sin fechas publicadas"; }
      else { estado = "confirmado"; tipo = /registr|inscrip|convocatoria/.test(t) ? "Registro / convocatoria" : /pago|deposit|calendario|dispers|cobr/.test(t) ? "Pago" : /entrega|tarjeta/.test(t) ? "Entrega" : /resultado|folio/.test(t) ? "Resultados" : "Comunicado"; }

      const ms = montos(cuerpo);
      let dato = resumen(c.parrafos || []) || "Abre el enlace oficial para leer el detalle.";
      dato += ms.length ? ` Montos que dice el comunicado: ${ms.join(", ")}.` : " Monto no publicado en el comunicado.";

      const angs = Object.keys(ANG).filter(k => has(t, ANG[k]).length);
      const programa = (PROGRAMAS.find(([k]) => nz(c.titulo).includes(k)) || PROGRAMAS.find(([k]) => t.includes(k)) || [null, c.titulo.slice(0, 40)])[1];
      const angs_disp = [...new Set([...(ANG_TIPO[estado === "anunciado" ? "anunciado" : tipo] || ANG_TIPO.Comunicado), ...angs])]
        .filter(a => a !== "monto" || ms.length);
      const claves = [...new Set(nz(c.titulo).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length >= 4 && !VACIAS.has(w)))].slice(0, 5);
      const id = slug(c.titulo);
      const meta = usoMeta(op.meta, claves, hoy);

      // puntaje para el top
      let score = ben.length * 2 + c.inc.length + c.focoHits * 6;
      if (c.fecha) score += Math.max(0, 10 - (hoy - c.fecha) / 864e5 / 3);
      if (meta && meta.sem >= 3) score -= 6;
      if (estado !== "confirmado" && estado !== "anunciado") score -= 50;

      const old = prev.find(p => p.id === id);
      const lugar = /estado de mexico|edomex|cdmx|ciudad de mexico|jalisco|guanajuato|nuevo leon|yucatan|oaxaca|chiapas|veracruz|puebla|michoacan|guerrero|sonora|sinaloa|tabasco|campeche|quintana roo|hidalgo|morelos|tlaxcala|zacatecas|durango|coahuila|chihuahua|tamaulipas|baja california|nayarit|colima|aguascalientes|queretaro|san luis potosi/.exec(nz(c.titulo));
      items.push({
        id, agregado: old && old.url === c.url ? old.agregado : iso(hoy),
        titulo: c.titulo, alcance: "Nacional", lugar: lugar ? "Menciona: " + lugar[0] : "",
        estado, tipo, fecha: c.fecha ? bonita(c.fecha) : "—", dato, url: c.url, url2: "",
        angulo: sugerirAngulo(angs_disp, meta, estado), fuente: c.fuente, programa, angs_disp, _score: score,
      });
      temas[id] = { claves, angs: angs_disp.length ? angs_disp : ["novedad"] };
    }

    // trampas: comunicados viejos cuyo título parece de este mes
    const mesHoy = MESES[hoy.getMonth()];
    const trampas = viejos.filter(v => v.fecha.getFullYear() < hoy.getFullYear() && nz(v.titulo).includes(mesHoy) && has(nz(v.titulo), BENEFICIO).length).slice(0, 2);
    for (const v of trampas) {
      const id = slug(v.titulo);
      if (items.some(i => i.id === id)) continue;
      items.push({ id, agregado: iso(hoy), titulo: v.titulo, alcance: "Nacional", lugar: "", estado: "descartado",
        tipo: "Comunicado viejo (" + bonita(v.fecha) + ")", fecha: bonita(v.fecha),
        dato: "Las fechas del título parecen de este mes, pero el comunicado es de " + v.fecha.getFullYear() + ". No aplica ahora.",
        url: v.url, url2: "", angulo: "No publicar.", fuente: v.fuente, _score: -99 });
    }

    items.sort((a, b) => b._score - a._score);
    const top = elegirTop(items);
    items.forEach(i => delete i._score);

    const okF = estadoFuentes.filter(f => f.ok).length;
    const corte = hoy.toLocaleString("es-MX", { timeZone: "America/Mexico_City", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }) + " CDMX";
    let alerta = "";
    if (trampas.length) alerta = "Trampa: circula \"" + trampas[0].titulo + "\", pero el comunicado es de " + trampas[0].fecha.getFullYear() + ".";
    if (okF < fuentes.length) alerta += (alerta ? " " : "") + `Se pudieron leer ${okF} de ${fuentes.length} fuentes.`;
    return { corte, alerta, top, items, temas, fuentes: estadoFuentes };
  }

  // Top 3: programas distintos y un ángulo distinto para cada uno.
  const FRASE = {
    pago: "Qué día te toca cobrar según el calendario oficial", consulta: "Cómo saber si ya te depositaron o en qué va tu trámite",
    problemas: "Qué hacer si no te llegó o hay un error", quien: "Quién recibe este apoyo", monto: "Cuánto reciben, con el monto oficial",
    registro: "Cómo y dónde registrarse", requisitos: "Qué documentos necesitas", novedad: "Qué se anunció y qué cambia",
  };
  function elegirTop(items, usadoMeta) {
    const top = [], progs = new Set(), angsUsados = new Set();
    const cand = items.filter(i => i.estado === "confirmado" || i.estado === "anunciado");
    for (const ronda of [true, false]) {
      for (const i of cand) {
        if (top.length >= 3) break;
        if (top.includes(i) || (ronda && progs.has(i.programa))) continue;
        const ops = (i.angs_disp && i.angs_disp.length ? i.angs_disp : ["novedad"]);
        const libres = usadoMeta ? ops.filter(a => !usadoMeta(i, a)) : ops;
        const a = libres.find(x => !angsUsados.has(x)) || ops.find(x => !angsUsados.has(x)) || ops[0];
        top.push(i); progs.add(i.programa); angsUsados.add(a);
        i._a = a;
      }
    }
    return top.map((i, k) => { const r = { n: k + 1, t: i.titulo, p: `${i.programa}. Ángulo: ${FRASE[i._a]}.${i.estado === "anunciado" ? " Es anuncio: no digas que ya hay registro." : ""}`, ang: i._a }; delete i._a; return r; });
  }
  const NOMBRE_ANG = { pago: "fechas de pago", registro: "cómo registrarse", requisitos: "requisitos", monto: "monto", quien: "quién califica", problemas: "problemas comunes", novedad: "qué cambia", consulta: "consulta de folio o estatus" };
  function sugerirAngulo(angs, meta, estado) {
    if (estado === "descartado") return "No publicar.";
    if (estado === "porconfirmar") return "Esperar confirmación oficial antes de publicar.";
    let op = angs.length ? angs : ["novedad"];
    if (meta && meta.total) {
      const libres = op.filter(a => !meta.usados[a]);
      if (libres.length) return `Ángulo nuevo para tu página: ${NOMBRE_ANG[libres[0]]} (ya usaste: ${Object.keys(meta.usados).map(k => NOMBRE_ANG[k]).join(", ")}).`;
      return `Tema ya publicado ${meta.total} veces${meta.sem >= 3 ? " (posible fatiga)" : ""}; si lo repites, prueba: ${NOMBRE_ANG[op[op.length - 1]]}.`;
    }
    return `Ángulo sugerido: ${NOMBRE_ANG[op[0]]}${estado === "anunciado" ? ", sin decir que ya hay registro" : ""}.`;
  }

  const api = { buscar, elegirTop, FRASE, parseArchive, parseArticulo, resumen, montos, FUENTES, nz };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RadarMotor = api;
})(typeof window !== "undefined" ? window : globalThis);
