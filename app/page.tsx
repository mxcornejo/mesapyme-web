"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle, ArrowLeft, CheckCheck, CheckCircle2, ChevronRight, CircleDot, ClipboardList, Download, Gauge,
  Inbox, KeyRound, Laptop, LifeBuoy, MessageSquare, Play, Plus, RotateCcw, Search, Send, ShieldCheck, Undo2,
  UserPlus, Wrench, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { avanzar, crearSolicitud, agregarComentario, filtrarCasos, exportarCsv, clasificar, type Caso } from "@/lib/model";

/* ---------- Datos y utilidades ---------- */

type Aviso = { texto: string; tipo: "ok" | "error" } | null;
type Vista = { nombre: "lista" } | { nombre: "nueva" } | { nombre: "detalle"; id: number };

const CLAVE = "mesapyme.solicitudes.v1";
const ESTADOS = ["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada"];
const PRIORIDADES = ["Baja", "Media", "Alta", "Crítica"];
const CATEGORIAS = [
  { valor: "Accesos", icono: <KeyRound />, texto: "Cuentas, contraseñas y permisos" },
  { valor: "Equipos", icono: <Laptop />, texto: "Computadores, impresoras y periféricos" },
];
const PASOS: Record<string, [string, string]> = {
  Nueva: ["Asignar un responsable", "Indica qué técnico atenderá este caso."],
  Asignada: ["Iniciar la atención", "El responsable puede comenzar a revisar la solicitud."],
  "En atención": ["Registrar la solución", "Describe la causa encontrada y qué se hizo para resolverla."],
  Resuelta: ["Confirmar la solución", "Revisa la solución. Si el problema sigue, reabre el caso explicando por qué."],
  Cerrada: ["Caso cerrado", "La atención terminó. El historial y la conversación quedan disponibles para consulta."],
};
const ACCIONES: Record<string, string> = {
  Asignar: "Responsable asignado", Atender: "Atención iniciada", Resolver: "Solución registrada",
  Reabrir: "Solicitud reabierta", Confirmar: "Cierre confirmado", Clasificar: "Prioridad clasificada",
};

const leer = (): Caso[] => JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
const guardar = (casos: Caso[]) => localStorage.setItem(CLAVE, JSON.stringify(casos));
const fecha = (iso: string) => new Date(iso).toLocaleString("es-CL", { dateStyle: "medium", timeStyle: "short" });
const fechaCorta = (iso: string) => new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short" });
const iniciales = (nombre: string) => nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase()).join("");
const prioridadDe = (impacto: number, urgencia: number) => {
  const p = impacto * urgencia;
  return p >= 9 ? "Crítica" : p >= 6 ? "Alta" : p >= 3 ? "Media" : "Baja";
};

function leerVista(): Vista {
  const hash = window.location.hash;
  if (hash === "#/nueva") return { nombre: "nueva" };
  const m = hash.match(/^#\/solicitud\/(\d+)$/);
  return m ? { nombre: "detalle", id: Number(m[1]) } : { nombre: "lista" };
}
const ir = (hash: string) => { window.location.hash = hash; };

/** Casos de ejemplo con nombres ficticios, creados con las mismas reglas del modelo. */
function ejemplos(): Caso[] {
  const hace = (dias: number, horas = 0) => new Date(Date.now() - (dias * 24 + horas) * 3600_000).toISOString();
  const c1 = crearSolicitud("Equipo de recepción no enciende el monitor", "Desde esta mañana el monitor queda en negro aunque el equipo arranca.", "Equipos", 1, hace(9));
  const cerrado = ["Asignar", "Atender", "Resolver", "Confirmar"].reduce<Caso>((c, a, i) =>
    avanzar(c, a, a === "Asignar" ? "Diego Soto" : a === "Resolver" ? "Cable de video suelto" : "", a === "Resolver" ? "Se reemplazó el cable HDMI" : "", hace(9 - i * 2)), c1);
  let c2: Caso = crearSolicitud("Permiso para la carpeta de Contabilidad", "Necesito acceso de lectura a la carpeta compartida de Contabilidad para el cierre de mes.", "Accesos", 2, hace(5));
  c2 = avanzar(c2, "Asignar", "Camila Rojas", "", hace(5, -2));
  c2 = avanzar(c2, "Atender", "", "", hace(4));
  c2 = avanzar(c2, "Resolver", "El usuario no estaba en el grupo de Finanzas", "Se agregó al grupo con permiso de lectura", hace(3));
  let c3: Caso = crearSolicitud("El notebook se reinicia al abrir planillas", "Cuando abro planillas grandes el notebook se reinicia sin aviso. Pasa dos o tres veces al día.", "Equipos", 3, hace(2));
  c3 = avanzar(c3, "Asignar", "Diego Soto", "", hace(2, -1));
  c3 = clasificar(c3, 3, 2, "Afecta el trabajo diario del área de ventas", "Diego Soto", hace(2, -2));
  c3 = avanzar(c3, "Atender", "", "", hace(1));
  c3 = { ...c3, comentarios: agregarComentario([], "Ana Pérez", "El problema comenzó después de la última actualización.", hace(1, -1)) };
  c3 = { ...c3, comentarios: agregarComentario(c3.comentarios ?? [], "Diego Soto", "Revisaré los registros del equipo y la temperatura del procesador.", hace(1, -2)) };
  let c4: Caso = crearSolicitud("Restablecer la contraseña del sistema de ventas", "La cuenta quedó bloqueada tras varios intentos y no puedo emitir boletas.", "Accesos", 4, hace(0, 5));
  c4 = clasificar(c4, 3, 3, "Bloquea la emisión de boletas", "Camila Rojas", hace(0, 4));
  c4 = avanzar(c4, "Asignar", "Camila Rojas", "", hace(0, 3));
  const c5 = crearSolicitud("No puedo ingresar al correo corporativo", "Al iniciar sesión aparece el mensaje “credenciales inválidas”, aunque la contraseña es correcta.", "Accesos", 5, hace(0, 1));
  return [c5, c4, c3, c2, cerrado];
}

/* ---------- Piezas pequeñas ---------- */

const Estado = ({ estado }: { estado: string }) => <span className="badge" data-estado={estado}>{estado}</span>;
const Prioridad = ({ prioridad }: { prioridad: string }) => <span className="priority" data-prioridad={prioridad}>{prioridad}</span>;
const Persona = ({ nombre }: { nombre?: string }) => nombre
  ? <span className="person"><span className="avatar" aria-hidden="true">{iniciales(nombre)}</span>{nombre}</span>
  : <span className="unassigned">Sin asignar</span>;

function Campo({ etiqueta, ayuda, children, className = "" }: { etiqueta: string; ayuda?: string; children: ReactNode; className?: string }) {
  return <label className={"field " + className}><span className="field-label">{etiqueta}</span>{children}{ayuda && <span className="field-hint">{ayuda}</span>}</label>;
}

function Encabezado({ titulo, migas, descripcion, acciones, etiquetas, tituloRef }: { titulo: ReactNode; migas: ReactNode; descripcion?: ReactNode; acciones?: ReactNode; etiquetas?: ReactNode; tituloRef: React.RefObject<HTMLHeadingElement | null> }) {
  return <header className="page-head">
    <div>
      <nav className="crumbs" aria-label="Ruta">{migas}</nav>
      <h1 ref={tituloRef} tabIndex={-1}>{titulo}</h1>
      {etiquetas && <div className="tags">{etiquetas}</div>}
      {descripcion && <p className="page-lede">{descripcion}</p>}
    </div>
    {acciones && <div className="page-actions">{acciones}</div>}
  </header>;
}

/* ---------- Portal ---------- */

export default function Portal() {
  const [casos, setCasos] = useState<Caso[]>([]);
  const [listo, setListo] = useState(false);
  const [vista, setVista] = useState<Vista>({ nombre: "lista" });
  const [aviso, setAviso] = useState<Aviso>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const primeraVista = useRef(true);

  const ok = (texto: string) => setAviso({ texto, tipo: "ok" });
  const fallo = (error: unknown, porDefecto: string) => setAviso({ texto: error instanceof Error ? error.message : porDefecto, tipo: "error" });

  useEffect(() => {
    try { setCasos(leer()); }
    catch { setAviso({ texto: "No se pudieron cargar las solicitudes guardadas.", tipo: "error" }); }
    setListo(true);
    const alCambiar = () => setVista(leerVista());
    alCambiar();
    window.addEventListener("hashchange", alCambiar);
    return () => window.removeEventListener("hashchange", alCambiar);
  }, []);

  // Al cambiar de vista: volver arriba y llevar el foco al título (lectores de pantalla y teclado).
  useEffect(() => {
    if (primeraVista.current) { primeraVista.current = false; return; }
    window.scrollTo({ top: 0 });
    tituloRef.current?.focus({ preventScroll: true });
  }, [vista]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  /** Lee lo guardado, aplica el cambio al caso y persiste. */
  function actualizar(id: number, cambio: (caso: Caso) => Caso) {
    const actuales = leer();
    const caso = actuales.find(item => item.id === id);
    if (!caso) throw new Error("Solicitud no encontrada.");
    const nuevo = cambio(caso);
    const nuevos = actuales.map(item => item.id === id ? nuevo : item);
    guardar(nuevos); setCasos(nuevos);
    return nuevo;
  }

  function registrar(datos: FormData) {
    const anteriores = leer();
    const caso = crearSolicitud(String(datos.get("titulo")), String(datos.get("descripcion")),
      String(datos.get("categoria")), (anteriores[0]?.id ?? 0) + 1, new Date().toISOString());
    const nuevos = [caso, ...anteriores];
    guardar(nuevos); setCasos(nuevos);
    ok(`Solicitud #${caso.id} registrada. El siguiente paso es asignar un responsable.`);
    ir(`#/solicitud/${caso.id}`);
  }

  function cargarEjemplos() {
    const datos = ejemplos();
    guardar(datos); setCasos(datos);
    ok("Se cargaron 5 solicitudes de ejemplo con datos ficticios.");
  }

  const seccion = vista.nombre === "detalle" ? "lista" : vista.nombre;
  const abiertas = casos.filter(c => c.estado !== "Cerrada").length;

  return <div className="app">
    <a className="skip-link" href="#contenido">Saltar al contenido</a>

    <aside className="sidebar">
      <a className="brand" href="#/" aria-label="MesaPyme, ir a solicitudes">
        <span className="brand-mark"><LifeBuoy /></span>
        <span><strong>MesaPyme</strong><small>Portal de soporte</small></span>
      </a>
      <nav className="side-nav" aria-label="Principal">
        <a href="#/" aria-current={seccion === "lista" ? "page" : undefined}><Inbox /> Solicitudes {listo && abiertas > 0 && <span className="count" aria-label={`${abiertas} abiertas`}>{abiertas}</span>}</a>
        <a href="#/nueva" aria-current={seccion === "nueva" ? "page" : undefined}><Plus /> Nueva solicitud</a>
      </nav>
      <div className="side-note">
        <span className="side-note-title"><span className="dot" aria-hidden="true" />Entorno de demostración</span>
        <p>Datos ficticios guardados solo en este navegador. Sin inicio de sesión ni roles.</p>
      </div>
    </aside>

    <main id="contenido" className="content">
      {!listo ? <div className="loading" aria-busy="true" aria-label="Cargando solicitudes" />
        : vista.nombre === "nueva" ? <NuevaSolicitud tituloRef={tituloRef} onRegistrar={datos => { try { registrar(datos); } catch (e) { fallo(e, "No se pudo registrar la solicitud."); } }} />
        : vista.nombre === "detalle" ? <Detalle key={vista.id} caso={casos.find(c => c.id === vista.id)} id={vista.id} tituloRef={tituloRef} actualizar={actualizar} ok={ok} fallo={fallo} />
        : <Listado casos={casos} tituloRef={tituloRef} onEjemplos={cargarEjemplos} />}
      <footer className="site-footer">MesaPyme · Prototipo académico con datos ficticios</footer>
    </main>

    <div className="toast-region" role="status" aria-live="polite">
      {aviso && <div className={"toast " + aviso.tipo}>
        {aviso.tipo === "ok" ? <CheckCircle2 /> : <AlertTriangle />}
        <p>{aviso.texto}</p>
        <button type="button" className="icon-btn" aria-label="Cerrar aviso" onClick={() => setAviso(null)}><X /></button>
      </div>}
    </div>
  </div>;
}

/* ---------- Vista: listado ---------- */

function Listado({ casos, tituloRef, onEjemplos }: { casos: Caso[]; tituloRef: React.RefObject<HTMLHeadingElement | null>; onEjemplos: () => void }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [responsable, setResponsable] = useState("");
  const q = busqueda.trim().replace(/^#/, "").toLocaleLowerCase("es-CL");
  const visibles = filtrarCasos(casos, estado, prioridad, responsable)
    .filter(c => !q || String(c.id) === q || c.titulo.toLocaleLowerCase("es-CL").includes(q));
  const hayFiltros = !!(busqueda || estado || prioridad || responsable);
  const limpiar = () => { setBusqueda(""); setEstado(""); setPrioridad(""); setResponsable(""); };

  function descargar() {
    const url = URL.createObjectURL(new Blob([exportarCsv(visibles)], { type: "text/csv;charset=utf-8" }));
    const enlace = document.createElement("a"); enlace.href = url; enlace.download = "solicitudes-mesapyme.csv"; enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const resumen = [
    { label: "Abiertas", valor: casos.filter(c => c.estado !== "Cerrada").length, nota: "Aún en curso" },
    { label: "Alta prioridad", valor: casos.filter(c => c.estado !== "Cerrada" && (c.prioridad === "Alta" || c.prioridad === "Crítica")).length, nota: "Alta o crítica, abiertas" },
    { label: "Por confirmar", valor: casos.filter(c => c.estado === "Resuelta").length, nota: "Esperan tu confirmación" },
    { label: "Cerradas", valor: casos.filter(c => c.estado === "Cerrada").length, nota: "Atención terminada" },
  ];

  return <>
    <Encabezado tituloRef={tituloRef} titulo="Solicitudes" migas={<span>Inicio</span>}
      descripcion="Registra problemas de accesos o equipos y sigue su atención hasta el cierre."
      acciones={<>
        <Button type="button" variant="outline" disabled={!visibles.length} onClick={descargar}><Download /> Exportar CSV</Button>
        <Button asChild><a href="#/nueva"><Plus /> Nueva solicitud</a></Button>
      </>} />

    <section className="stats" aria-label="Resumen">
      {resumen.map(s => <div key={s.label} className="stat">
        <span className="stat-label">{s.label}</span>
        <strong className="stat-value">{s.valor}</strong>
        <span className="stat-note">{s.nota}</span>
      </div>)}
    </section>

    <section className="card" aria-labelledby="listado-titulo">
      <h2 id="listado-titulo" className="sr-only">Listado de solicitudes</h2>
      <div className="toolbar">
        <label className="search">
          <span className="sr-only">Buscar por número o asunto</span>
          <Search aria-hidden="true" />
          <Input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar por número o asunto" />
        </label>
        <label className="toolbar-field"><span className="sr-only">Estado</span>
          <select value={estado} onChange={e => setEstado(e.target.value)}><option value="">Todos los estados</option>{ESTADOS.map(e => <option key={e}>{e}</option>)}</select>
        </label>
        <label className="toolbar-field"><span className="sr-only">Prioridad</span>
          <select value={prioridad} onChange={e => setPrioridad(e.target.value)}><option value="">Todas las prioridades</option>{PRIORIDADES.map(e => <option key={e}>{e}</option>)}</select>
        </label>
        <label className="toolbar-field"><span className="sr-only">Responsable</span>
          <Input value={responsable} onChange={e => setResponsable(e.target.value)} placeholder="Responsable" />
        </label>
      </div>

      {casos.length === 0 ? <div className="empty">
        <span className="empty-icon"><ClipboardList /></span>
        <strong>Aún no hay solicitudes</strong>
        <p>Registra tu primer caso o carga algunos ejemplos para recorrer el portal.</p>
        <div className="empty-actions">
          <Button asChild><a href="#/nueva"><Plus /> Registrar una solicitud</a></Button>
          <Button type="button" variant="outline" onClick={onEjemplos}>Cargar ejemplos</Button>
        </div>
      </div>
      : visibles.length === 0 ? <div className="empty">
        <span className="empty-icon"><Search /></span>
        <strong>No hay coincidencias</strong>
        <p>Prueba con otros filtros o límpialos para ver todas las solicitudes.</p>
        <div className="empty-actions"><Button type="button" variant="outline" onClick={limpiar}><RotateCcw /> Limpiar filtros</Button></div>
      </div>
      : <div className="table-wrap">
        <table className="table">
          <thead><tr><th scope="col">N.º</th><th scope="col">Asunto</th><th scope="col">Estado</th><th scope="col">Prioridad</th><th scope="col">Responsable</th><th scope="col">Registrada</th><th scope="col"><span className="sr-only">Abrir</span></th></tr></thead>
          <tbody>
            {visibles.map(c => <tr key={c.id} onClick={() => ir(`#/solicitud/${c.id}`)}>
              <td className="cell-id">#{c.id}</td>
              <td className="cell-subject"><a href={`#/solicitud/${c.id}`} onClick={e => e.stopPropagation()}>{c.titulo}</a><span>{c.categoria}</span></td>
              <td data-label="Estado"><Estado estado={c.estado} /></td>
              <td data-label="Prioridad"><Prioridad prioridad={c.prioridad} /></td>
              <td data-label="Responsable"><Persona nombre={c.responsable} /></td>
              <td data-label="Registrada" className="cell-date"><time dateTime={c.fecha} title={fecha(c.fecha)}>{fechaCorta(c.fecha)}</time></td>
              <td className="cell-go" aria-hidden="true"><ChevronRight /></td>
            </tr>)}
          </tbody>
        </table>
      </div>}

      {casos.length > 0 && <div className="table-foot">
        <span>Mostrando <strong>{visibles.length}</strong> de {casos.length} · Más recientes primero</span>
        {hayFiltros && <button type="button" className="link-btn" onClick={limpiar}><RotateCcw /> Limpiar filtros</button>}
      </div>}
    </section>
  </>;
}

/* ---------- Vista: nueva solicitud ---------- */

function NuevaSolicitud({ tituloRef, onRegistrar }: { tituloRef: React.RefObject<HTMLHeadingElement | null>; onRegistrar: (datos: FormData) => void }) {
  const [largo, setLargo] = useState(0);
  const enviar = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); onRegistrar(new FormData(event.currentTarget)); };

  return <>
    <Encabezado tituloRef={tituloRef} titulo="Nueva solicitud" migas={<><a href="#/">Solicitudes</a><ChevronRight aria-hidden="true" /><span aria-current="page">Nueva</span></>}
      descripcion="Describe el problema con tus palabras. El equipo de soporte lo revisará y te asignará un responsable." />

    <div className="split">
      <form className="card form-card" onSubmit={enviar}>
        <Campo etiqueta="Asunto" ayuda="Resume el problema en una frase.">
          <Input required name="titulo" maxLength={150} placeholder="Ej.: No puedo acceder a mi correo" autoComplete="off" />
        </Campo>

        <fieldset className="field">
          <legend className="field-label">Categoría</legend>
          <div className="choice-grid">
            {CATEGORIAS.map((c, i) => <label key={c.valor} className="choice">
              <input type="radio" name="categoria" value={c.valor} defaultChecked={i === 0} />
              <span className="choice-icon">{c.icono}</span>
              <span><strong>{c.valor}</strong><small>{c.texto}</small></span>
            </label>)}
          </div>
        </fieldset>

        <Campo etiqueta="Descripción">
          <Textarea required name="descripcion" maxLength={2000} rows={6} onChange={e => setLargo(e.target.value.length)}
            placeholder="¿Qué ocurrió, desde cuándo y qué estabas haciendo? Incluye cualquier mensaje de error." />
          <span className="field-row"><span className="field-hint">No incluyas contraseñas ni otros datos sensibles.</span><span className="field-hint counter">{largo} / 2000</span></span>
        </Campo>

        <div className="form-actions">
          <Button asChild variant="outline"><a href="#/">Cancelar</a></Button>
          <Button type="submit"><Send /> Registrar solicitud</Button>
        </div>
      </form>

      <aside className="card aside-card" aria-labelledby="despues-titulo">
        <h2 id="despues-titulo" className="card-title">Qué pasa después</h2>
        <ol className="steps">
          <li><span>1</span><div><strong>Revisión y asignación</strong><p>Soporte revisa el caso, define su prioridad y asigna un técnico.</p></div></li>
          <li><span>2</span><div><strong>Atención</strong><p>El técnico diagnostica el problema y registra la solución aplicada.</p></div></li>
          <li><span>3</span><div><strong>Tu confirmación</strong><p>Confirmas que quedó resuelto o reabres el caso explicando por qué.</p></div></li>
        </ol>
        <p className="aside-tip"><ShieldCheck /> Puedes seguir cada paso desde el detalle de la solicitud.</p>
      </aside>
    </div>
  </>;
}

/* ---------- Vista: detalle ---------- */

type Acciones = {
  actualizar: (id: number, cambio: (caso: Caso) => Caso) => Caso;
  ok: (texto: string) => void;
  fallo: (error: unknown, porDefecto: string) => void;
};

function Escala({ nombre, valor, set }: { nombre: string; valor: number; set: (n: number) => void }) {
  return <fieldset className="field"><legend className="field-label">{nombre}</legend>
    <div className="segmented">{[["1", "Baja"], ["2", "Media"], ["3", "Alta"]].map(([v, t]) =>
      <label key={v}><input type="radio" name={nombre} checked={valor === Number(v)} onChange={() => set(Number(v))} /><span>{t}</span></label>)}</div>
  </fieldset>;
}

function Detalle({ caso, id, tituloRef, actualizar, ok, fallo }: { caso?: Caso; id: number; tituloRef: React.RefObject<HTMLHeadingElement | null> } & Acciones) {
  const [impacto, setImpacto] = useState(2);
  const [urgencia, setUrgencia] = useState(2);

  if (!caso) return <>
    <Encabezado tituloRef={tituloRef} titulo={`Solicitud #${id}`} migas={<><a href="#/">Solicitudes</a><ChevronRight aria-hidden="true" /><span>#{id}</span></>} />
    <div className="card empty">
      <span className="empty-icon"><Search /></span>
      <strong>No encontramos esta solicitud</strong>
      <p>Es posible que se haya registrado en otro navegador.</p>
      <div className="empty-actions"><Button asChild variant="outline"><a href="#/"><ArrowLeft /> Volver a solicitudes</a></Button></div>
    </div>
  </>;

  const indice = ESTADOS.indexOf(caso.estado);
  const [pasoTitulo, pasoTexto] = PASOS[caso.estado] ?? ["", ""];
  const clasificable = !["Resuelta", "Cerrada", "Cancelada"].includes(caso.estado);
  const actividad = [{ fecha: caso.fecha, accion: "Solicitud registrada", detalle: "" },
    ...(caso.historial ?? []).map(h => ({ ...h, accion: ACCIONES[h.accion] ?? h.accion }))].reverse();

  function gestionar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; const datos = new FormData(form);
    const boton = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
    try {
      const nuevo = actualizar(id, c => avanzar(c, boton.value, String(datos.get("detalle") ?? ""), String(datos.get("solucion") ?? "")));
      ok(`Solicitud #${id}: ${nuevo.estado.toLowerCase()}.`); form.reset();
    } catch (error) { fallo(error, "No se pudo actualizar."); }
  }
  function comentar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; const datos = new FormData(form);
    try {
      actualizar(id, c => ({ ...c, comentarios: agregarComentario(c.comentarios ?? [], String(datos.get("autor") ?? ""), String(datos.get("comentario") ?? "")) }));
      form.reset(); ok("Comentario agregado.");
    } catch (error) { fallo(error, "No se pudo guardar el comentario."); }
  }
  function priorizar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; const datos = new FormData(form);
    try {
      const nuevo = actualizar(id, c => clasificar(c, impacto, urgencia, String(datos.get("motivo") ?? ""), String(datos.get("clasificador") ?? "")));
      form.reset(); ok(`Prioridad actualizada a ${nuevo.prioridad.toLowerCase()}.`);
    } catch (error) { fallo(error, "No se pudo clasificar."); }
  }


  return <>
    <Encabezado tituloRef={tituloRef} titulo={caso.titulo}
      migas={<><a href="#/">Solicitudes</a><ChevronRight aria-hidden="true" /><span aria-current="page">#{caso.id}</span></>}
      etiquetas={<><span className="case-id">#{caso.id}</span><Estado estado={caso.estado} /><Prioridad prioridad={caso.prioridad} /><span className="tag-text">{caso.categoria}</span></>}
      descripcion={caso.responsable ? <>Atiende {caso.responsable} · Registrada el {fecha(caso.fecha)}</> : <>Registrada el {fecha(caso.fecha)}</>} />

    <section className="card stepper-card" aria-label="Progreso de la solicitud">
      <ol className="stepper">
        {ESTADOS.map((e, i) => <li key={e} className={i < indice ? "done" : i === indice ? "current" : ""} aria-current={i === indice ? "step" : undefined}>
          <span className="step-dot">{i < indice ? <CheckCheck /> : i + 1}</span><span className="step-name">{e}</span>
        </li>)}
      </ol>
    </section>

    <div className="detail">
        <section className="card next-card detail-next" data-estado={caso.estado} aria-labelledby="paso-titulo">
          <span className="eyebrow">{caso.estado === "Cerrada" ? "Estado final" : "Siguiente paso"}</span>
          <h2 id="paso-titulo" className="card-title">{pasoTitulo}</h2>
          <p className="muted">{pasoTexto}</p>
          {caso.estado === "Nueva" && <form className="stack" key="nueva" onSubmit={gestionar}>
            <Campo etiqueta="Técnico responsable"><Input required name="detalle" maxLength={100} placeholder="Nombre y apellido" /></Campo>
            <Button value="Asignar" className="btn-block"><UserPlus /> Asignar responsable</Button>
          </form>}
          {caso.estado === "Asignada" && <form className="stack" key="asignada" onSubmit={gestionar}>
            <Button value="Atender" className="btn-block"><Play /> Iniciar atención</Button>
          </form>}
          {caso.estado === "En atención" && <form className="stack" key="atencion" onSubmit={gestionar}>
            <Campo etiqueta="Diagnóstico"><Textarea required name="detalle" rows={3} placeholder="¿Cuál fue la causa?" /></Campo>
            <Campo etiqueta="Solución aplicada"><Textarea required name="solucion" rows={3} placeholder="¿Qué se hizo para resolverlo?" /></Campo>
            <Button value="Resolver" className="btn-block"><Wrench /> Registrar solución</Button>
          </form>}
          {caso.estado === "Resuelta" && <div className="stack" key="resuelta">
            <form onSubmit={gestionar}><Button value="Confirmar" className="btn-block"><CheckCheck /> Confirmar y cerrar</Button></form>
            <details className="disclosure">
              <summary>¿El problema sigue? Reabrir el caso</summary>
              <form className="stack" onSubmit={gestionar}>
                <Campo etiqueta="Motivo de reapertura"><Textarea required name="detalle" rows={3} placeholder="Explica qué sigue fallando" /></Campo>
                <Button value="Reabrir" variant="outline" className="btn-block"><Undo2 /> Reabrir solicitud</Button>
              </form>
            </details>
          </div>}
          {caso.estado === "Cerrada" && <p className="closed-note"><CheckCircle2 /> Atención terminada</p>}
        </section>

      <div className="detail-main">
        <section className="card" aria-labelledby="desc-titulo">
          <h2 id="desc-titulo" className="card-title">Descripción</h2>
          <p className="description">{caso.descripcion}</p>
        </section>

        <section className="card" aria-labelledby="conv-titulo">
          <h2 id="conv-titulo" className="card-title"><MessageSquare /> Conversación <span className="card-count">{caso.comentarios?.length ?? 0}</span></h2>
          {caso.comentarios?.length
            ? <ol className="comments">{caso.comentarios.map((c, i) => <li key={i}>
                <span className="avatar" aria-hidden="true">{iniciales(c.autor)}</span>
                <div><p className="comment-meta"><strong>{c.autor}</strong><time dateTime={c.fecha}>{fecha(c.fecha)}</time></p><p className="comment-text">{c.texto}</p></div>
              </li>)}</ol>
            : <p className="muted">Todavía no hay comentarios. Agrega antecedentes que ayuden a resolver el caso.</p>}
          <form className="comment-form" onSubmit={comentar}>
            <Campo etiqueta="Tu nombre" className="field-short"><Input required name="autor" maxLength={100} autoComplete="name" /></Campo>
            <Campo etiqueta="Comentario"><Textarea required name="comentario" maxLength={2000} rows={3} placeholder="Escribe un mensaje para el caso…" /></Campo>
            <div><Button type="submit"><Send /> Enviar comentario</Button></div>
          </form>
        </section>

        <section className="card" aria-labelledby="act-titulo">
          <h2 id="act-titulo" className="card-title">Actividad</h2>
          <ol className="timeline">{actividad.map((h, i) => <li key={i}>
            <span className="timeline-dot" aria-hidden="true"><CircleDot /></span>
            <div><p className="timeline-head"><strong>{h.accion}</strong><time dateTime={h.fecha}>{fecha(h.fecha)}</time></p>{h.detalle && <p className="timeline-detail">{h.detalle}</p>}</div>
          </li>)}</ol>
        </section>
      </div>

      <aside className="detail-side">

        <section className="card" aria-labelledby="datos-titulo">
          <h2 id="datos-titulo" className="card-title">Detalles</h2>
          <dl className="facts">
            <div><dt>Estado</dt><dd><Estado estado={caso.estado} /></dd></div>
            <div><dt>Prioridad</dt><dd><Prioridad prioridad={caso.prioridad} /></dd></div>
            <div><dt>Categoría</dt><dd>{caso.categoria}</dd></div>
            <div><dt>Responsable</dt><dd><Persona nombre={caso.responsable} /></dd></div>
            <div><dt>Registrada</dt><dd>{fecha(caso.fecha)}</dd></div>
          </dl>
        </section>

        {clasificable && <section className="card" aria-labelledby="prio-titulo">
          <h2 id="prio-titulo" className="card-title"><Gauge /> Clasificar prioridad</h2>
          <form className="stack" onSubmit={priorizar}>
            <Escala nombre="Impacto" valor={impacto} set={setImpacto} />
            <Escala nombre="Urgencia" valor={urgencia} set={setUrgencia} />
            <p className="preview">Prioridad resultante <Prioridad prioridad={prioridadDe(impacto, urgencia)} /></p>
            <Campo etiqueta="Motivo"><Input name="motivo" required maxLength={500} placeholder="Por qué tiene esta prioridad" /></Campo>
            <Campo etiqueta="Clasificado por"><Input name="clasificador" required maxLength={100} placeholder="Tu nombre" /></Campo>
            <Button type="submit" variant="outline" className="btn-block">Actualizar prioridad</Button>
          </form>
        </section>}
      </aside>
    </div>
  </>;
}
