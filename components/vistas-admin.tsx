"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowLeft, BellRing, CheckCircle2, ChevronLeft, ChevronRight, CircleDot, Clock, Download, History, LogIn, Plus,
  RotateCcw, Save, Search, ShieldCheck, Tag, Timer, Ban,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  PRIORIDADES, alertaReconocida, cambiarEstadoCategoria, estaVencido, exportarCsv, filtrarCasos, guardarCategoria, nuevaVersionPolitica,
  politicaVigente, reconocerAlerta, tiempoMedioHoras, vencimiento, versionActual, type Caso,
} from "@/lib/model";
import {
  Campo, Encabezado, Estado, Persona, Prioridad, descargarCsv, fecha, fechaHora, hora, ir,
  type Configuracion, type Rol, type TituloRef,
} from "@/components/piezas";

const ESTADOS = ["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada", "Cancelada"];
const FINALIZADOS = ["Resuelta", "Cerrada", "Cancelada"];
const POR_PAGINA = 10;
const Inicio = () => <><a href="#/">Inicio</a><ChevronRight aria-hidden="true" /></>;

/* ---------- Acceso ---------- */

import { TECNICOS } from "@/components/piezas";
export function Acceso({ tituloRef, onIngresar }: { tituloRef: TituloRef; onIngresar: (rol: Rol, tecnico?: string) => void }) {
  const [tecnico, elegir] = useState(TECNICOS[0]);
  const [rol, setRol] = useState<Rol>("Solicitante");
  return <>
    <Encabezado tituloRef={tituloRef} titulo="Acceso a MesaPyme" migas={<span>Demostración local</span>} />

    <section className="card auth-card" aria-labelledby="bienvenida">
      <span className="eyebrow">Inicio de sesión</span>
      <h2 id="bienvenida" className="auth-title">Bienvenido a MesaPyme</h2>
      <p className="auth-lede">Gestiona solicitudes y conoce su avance en un solo lugar.</p>

      <form className="stack" onSubmit={e => { e.preventDefault(); onIngresar(rol, rol === "Técnico" ? tecnico : undefined); }}>
        <fieldset className="field">
          <legend className="field-label">Ingresar como</legend>
          <div className="segmented">
            {(["Solicitante", "Técnico", "Administrador"] as Rol[]).map(r => <label key={r}>
              <input type="radio" name="rol" checked={rol === r} onChange={() => setRol(r)} /><span>{r}</span>
            </label>)}
          </div>
        </fieldset>
        {rol === "Técnico" && <Campo etiqueta="Técnico de demostración"><select value={tecnico} onChange={e => elegir(e.target.value)}>{TECNICOS.map(t => <option key={t}>{t}</option>)}</select></Campo>}
        <Button type="submit" className="btn-block"><LogIn /> Entrar a la demostración</Button>
      </form>

      <div className="auth-notes">
        <p>Elige un rol para explorar las opciones disponibles en este navegador.</p>
      </div>
      <p className="aside-tip"><ShieldCheck /> Demostración: el inicio de sesión es simulado. Ingresas directamente con el rol elegido.</p>

    </section>
  </>;
}

export function SinPermiso({ tituloRef, titulo }: { tituloRef: TituloRef; titulo: string }) {
  return <>
    <Encabezado tituloRef={tituloRef} titulo={titulo} migas={<><Inicio /><span aria-current="page">{titulo}</span></>} />
    <div className="card empty">
      <span className="empty-icon"><ShieldCheck /></span>
      <strong>Esta sección es para administración</strong>
      <p>Tu rol actual no tiene acceso. Cierra sesión e ingresa como administrador para verla.</p>
      <div className="empty-actions"><Button asChild variant="outline"><a href="#/"><ArrowLeft /> Volver a solicitudes</a></Button></div>
    </div>
  </>;
}

/* ---------- Resumen de soporte ---------- */

function Plazo({ caso, config }: { caso: Caso; config: Configuracion }) {
  const limite = vencimiento(caso, config.politicas);
  if (FINALIZADOS.includes(caso.estado) || !limite) return <span className="muted">—</span>;
  return estaVencido(caso, config.politicas)
    ? <span className="overdue"><Timer aria-hidden="true" /> Venció {fechaHora(limite)}</span>
    : <time className="cell-date" dateTime={limite}>{fechaHora(limite)}</time>;
}

export function Resumen({ casos, config, tituloRef }: { casos: Caso[]; config: Configuracion; tituloRef: TituloRef }) {
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [responsable, setResponsable] = useState("");
  const [pagina, setPagina] = useState(1);
  const [sincronizado] = useState(() => hora());

  const responsables = [...new Set(casos.flatMap(c => c.responsable ? [c.responsable] : []))].sort((a, b) => a.localeCompare(b, "es-CL"));
  const filtrados = filtrarCasos(casos, estado, prioridad, "").filter(c => !responsable || c.responsable === responsable);
  const activos = filtrados.filter(c => !FINALIZADOS.includes(c.estado));
  const vencidos = activos.filter(c => estaVencido(c, config.politicas));
  const medio = tiempoMedioHoras(filtrados);
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const actual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);
  const hayFiltros = !!(estado || prioridad || responsable);
  const filtrar = (set: (v: string) => void) => (v: string) => { set(v); setPagina(1); };
  const limpiar = () => { setEstado(""); setPrioridad(""); setResponsable(""); setPagina(1); };

  const indicadores = [
    { label: "Casos filtrados", valor: String(filtrados.length), nota: hayFiltros ? "Según los filtros aplicados" : "Todas las solicitudes" },
    { label: "Activos", valor: String(activos.length), nota: "Sin resolver ni cerrar" },
    { label: "Vencidos activos", valor: String(vencidos.length), nota: "Fuera del plazo de resolución", alerta: vencidos.length > 0 },
    { label: "Tiempo medio", valor: medio === null ? "—" : `${medio.toLocaleString("es-CL", { maximumFractionDigits: 1 })} h`, nota: "Hasta la resolución" },
  ];

  return <>
    <Encabezado tituloRef={tituloRef} titulo="Resumen de soporte"
      migas={<><Inicio /><span aria-current="page">Resumen</span></>}
      descripcion={<>Consulta local a las {sincronizado}</>}
      acciones={<Button type="button" onClick={() => descargarCsv(exportarCsv(filtrados), "resumen-mesapyme.csv")}><Download /> Exportar CSV</Button>} />

    <section className="stats" aria-label="Indicadores">
      {indicadores.map(s => <div key={s.label} className="stat" data-alerta={s.alerta || undefined}>
        <span className="stat-label">{s.label}</span>
        <strong className="stat-value">{s.valor}</strong>
        <span className="stat-note">{s.nota}</span>
      </div>)}
    </section>

    <section className="card" aria-labelledby="resumen-titulo">
      <h2 id="resumen-titulo" className="sr-only">Casos del resumen</h2>
      <div className="toolbar toolbar-3">
        <Campo etiqueta="Estado"><select value={estado} onChange={e => filtrar(setEstado)(e.target.value)}><option value="">Todos</option>{ESTADOS.map(e => <option key={e}>{e}</option>)}</select></Campo>
        <Campo etiqueta="Prioridad"><select value={prioridad} onChange={e => filtrar(setPrioridad)(e.target.value)}><option value="">Todas</option>{PRIORIDADES.map(p => <option key={p}>{p}</option>)}</select></Campo>
        <Campo etiqueta="Responsable"><select value={responsable} onChange={e => filtrar(setResponsable)(e.target.value)}><option value="">Todos</option>{responsables.map(r => <option key={r}>{r}</option>)}</select></Campo>
      </div>

      {filtrados.length === 0 ? <div className="empty">
        <span className="empty-icon"><Search /></span>
        <strong>{casos.length ? "No hay coincidencias" : "Aún no hay solicitudes"}</strong>
        <p>{casos.length ? "Prueba con otros filtros o límpialos para ver todos los casos." : "Cuando se registren solicitudes, verás aquí sus indicadores."}</p>
        {hayFiltros && <div className="empty-actions"><Button type="button" variant="outline" onClick={limpiar}><RotateCcw /> Limpiar filtros</Button></div>}
      </div>
      : <div className="table-wrap">
        <table className="table">
          <thead><tr><th scope="col">N.º</th><th scope="col">Asunto</th><th scope="col">Estado</th><th scope="col">Responsable</th><th scope="col">Prioridad</th><th scope="col">Plazo</th></tr></thead>
          <tbody>
            {visibles.map(c => <tr key={c.id} onClick={() => ir(`#/solicitud/${c.id}`)}>
              <td className="cell-id">#{c.id}</td>
              <td className="cell-subject"><a href={`#/solicitud/${c.id}`} onClick={e => e.stopPropagation()}>{c.titulo}</a><span>{c.categoria}</span></td>
              <td data-label="Estado"><Estado estado={c.estado} /></td>
              <td data-label="Responsable"><Persona nombre={c.responsable} /></td>
              <td data-label="Prioridad"><Prioridad prioridad={c.prioridad} /></td>
              <td data-label="Plazo"><Plazo caso={c} config={config} /></td>
            </tr>)}
          </tbody>
        </table>
      </div>}

      <div className="table-foot">
        <span>
          {filtrados.length ? <>Mostrando <strong>{(actual - 1) * POR_PAGINA + 1}–{(actual - 1) * POR_PAGINA + visibles.length}</strong> de {filtrados.length} · </> : null}
          Página {actual} de {paginas}
        </span>
        <span className="pager">
          {hayFiltros && <button type="button" className="link-btn" onClick={limpiar}><RotateCcw /> Limpiar filtros</button>}
          <button type="button" className="icon-btn" aria-label="Página anterior" disabled={actual <= 1} onClick={() => setPagina(actual - 1)}><ChevronLeft /></button>
          <button type="button" className="icon-btn" aria-label="Página siguiente" disabled={actual >= paginas} onClick={() => setPagina(actual + 1)}><ChevronRight /></button>
        </span>
      </div>
      <p className="card-foot-note">Tiempo medio: desde la creación hasta la última resolución de los casos Resueltos o Cerrados.</p>
    </section>
  </>;
}

/* ---------- Categorías y plazos ---------- */

type Guardar = (config: Configuracion, mensaje: string) => Promise<void>;
type Fallo = (error: unknown, porDefecto: string) => void;

export function Configuraciones({ config, tituloRef, onGuardar, fallo }: { config: Configuracion; tituloRef: TituloRef; onGuardar: Guardar; fallo: Fallo }) {
  return <>
    <Encabezado tituloRef={tituloRef} titulo="Categorías y plazos"
      migas={<><Inicio /><span aria-current="page">Configuración</span></>}
      descripcion="Define cómo se clasifican las solicitudes y cuánto tiempo hay para resolverlas según su prioridad." />
    <div className="config-grid">
      <Categorias config={config} onGuardar={onGuardar} fallo={fallo} />
      <Politicas config={config} onGuardar={onGuardar} fallo={fallo} />
    </div>
  </>;
}

function Categorias({ config, onGuardar, fallo }: { config: Configuracion; onGuardar: Guardar; fallo: Fallo }) {
  const [seleccion, setSeleccion] = useState(config.categorias[0]?.nombre ?? "");
  const actual = config.categorias.find(c => c.nombre === seleccion);

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    const nombre = String(datos.get("nombre") ?? "").trim();
    try {
      const categorias = guardarCategoria(config.categorias, nombre, String(datos.get("descripcion") ?? ""), actual?.nombre ?? "");
      await onGuardar({ ...config, categorias }, actual ? `Categoría «${nombre}» actualizada.` : `Categoría «${nombre}» creada.`);
      setSeleccion(nombre);
    } catch (e) { fallo(e, "No se pudo guardar la categoría."); }
  }
  async function alternar() {
    if (!actual) return;
    try {
      await onGuardar({ ...config, categorias: cambiarEstadoCategoria(config.categorias, actual.nombre, !actual.activa) },
        actual.activa ? `Categoría «${actual.nombre}» desactivada.` : `Categoría «${actual.nombre}» activada.`);
    } catch (e) { fallo(e, "No se pudo cambiar la categoría."); }
  }

  return <section className="card config-card" aria-labelledby="cat-titulo">
    <div className="card-head">
      <h2 id="cat-titulo" className="card-title"><Tag /> Categorías</h2>
      <Button type="button" variant="outline" onClick={() => setSeleccion("")}><Plus /> Nueva categoría</Button>
    </div>

    <ul className="option-list" aria-label="Categorías existentes">
      {config.categorias.map(c => <li key={c.nombre}>
        <button type="button" aria-pressed={c.nombre === seleccion} onClick={() => setSeleccion(c.nombre)}>
          <span><strong>{c.nombre}</strong><small>{c.descripcion || "Sin descripción"}</small></span>
          <span className="badge" data-estado={c.activa ? "Resuelta" : "Cerrada"}>{c.activa ? "Activa" : "Inactiva"}</span>
        </button>
      </li>)}
    </ul>

    <form className="stack config-form" key={seleccion || "nueva"} onSubmit={guardar}>
      <span className="eyebrow">{actual ? `Editar «${actual.nombre}»` : "Nueva categoría"}</span>
      <Campo etiqueta={<>Nombre <span aria-hidden="true">*</span></>}><Input required name="nombre" maxLength={60} defaultValue={actual?.nombre} placeholder="Ej.: Software" autoComplete="off" /></Campo>
      <Campo etiqueta="Descripción"><Input name="descripcion" maxLength={200} defaultValue={actual?.descripcion} placeholder="Qué tipo de problemas agrupa" autoComplete="off" /></Campo>
      <div className="form-row">
        <Button type="submit"><Save /> Guardar categoría</Button>
        {actual && <Button type="button" variant="outline" onClick={alternar}>{actual.activa ? <><Ban /> Desactivar</> : <><CheckCircle2 /> Activar</>}</Button>}
      </div>
    </form>
    <p className="card-foot-note">Desactivar impide nuevos usos y conserva la información de las solicitudes anteriores.</p>
  </section>;
}

function Politicas({ config, onGuardar, fallo }: { config: Configuracion; onGuardar: Guardar; fallo: Fallo }) {
  const [prioridad, setPrioridad] = useState("Alta");
  const ahora = new Date().toISOString();
  const vigente = politicaVigente(config.politicas, prioridad, ahora);
  const versiones = config.politicas.filter(p => p.prioridad === prioridad).sort((a, b) => b.version - a.version);

  async function crear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const horas = Number(new FormData(form).get("horas"));
    try {
      const politicas = nuevaVersionPolitica(config.politicas, prioridad, horas);
      await onGuardar({ ...config, politicas }, `Prioridad ${prioridad.toLowerCase()}: versión ${versionActual(politicas, prioridad)} con ${horas} h.`);
      form.reset();
    } catch (e) { fallo(e, "No se pudo crear la versión."); }
  }

  return <section className="card config-card" aria-labelledby="pol-titulo">
    <div className="card-head"><h2 id="pol-titulo" className="card-title"><Clock /> Políticas de plazo</h2></div>

    <table className="mini-table">
      <caption className="sr-only">Plazos vigentes por prioridad</caption>
      <thead><tr><th scope="col">Prioridad</th><th scope="col">Plazo</th><th scope="col">Versión</th></tr></thead>
      <tbody>{PRIORIDADES.slice().reverse().map(p => {
        const v = politicaVigente(config.politicas, p, ahora);
        return <tr key={p}><td><Prioridad prioridad={p} /></td><td>{v ? `${v.horas} h corridas` : "—"}</td><td>v{v?.version ?? 0}</td></tr>;
      })}</tbody>
    </table>

    <form className="stack config-form" key={prioridad + (vigente?.version ?? 0)} onSubmit={crear}>
      <span className="eyebrow">Nueva versión</span>
      <Campo etiqueta={<>Prioridad <span aria-hidden="true">*</span></>}>
        <select value={prioridad} onChange={e => setPrioridad(e.target.value)}>{PRIORIDADES.map(p => <option key={p}>{p}</option>)}</select>
      </Campo>
      <Campo etiqueta={<>Horas corridas <span aria-hidden="true">*</span></>} ayuda="Entre 1 y 720 horas, contadas desde el registro de la solicitud.">
        <Input required name="horas" type="number" inputMode="numeric" min={1} max={720} step={1} defaultValue={vigente?.horas} />
      </Campo>
      <p className="preview">Versión actual <strong>v{vigente?.version ?? 0} · {vigente?.horas ?? "—"} h</strong></p>
      <div className="form-row"><Button type="submit"><History /> Crear nueva versión</Button></div>
    </form>

    {versiones.length > 1 && <details className="disclosure">
      <summary>Historial de versiones · {prioridad}</summary>
      <ol className="version-list">{versiones.map(v => <li key={v.version}>
        <strong>v{v.version}</strong><span>{v.horas} h</span><span className="muted">{v.version === 1 ? "Versión inicial" : `Desde ${fecha(v.desde)}`}</span>
      </li>)}</ol>
    </details>}
    <p className="card-foot-note">Se aplica a casos nuevos o reclasificados. No modifica automáticamente los casos activos.</p>
  </section>;
}

/* ---------- Alertas y seguimiento ---------- */

export function alertasPendientes(casos: Caso[], config: Configuracion) {
  return casos.filter(c => c.alerta !== false && estaVencido(c, config.politicas) && !alertaReconocida(c)).length;
}

export function Alertas({ casos, config, tituloRef, autor, actualizar, ok, fallo }: {
  casos: Caso[]; config: Configuracion; tituloRef: TituloRef; autor: string;
  actualizar: (id: number, cambio: (caso: Caso) => Caso, comando: Record<string,unknown>) => Promise<Caso>; ok: (texto: string) => void; fallo: Fallo;
}) {
  const alertas = casos.filter(c => c.alerta !== false && estaVencido(c, config.politicas))
    .sort((a, b) => (vencimiento(a, config.politicas) ?? "").localeCompare(vencimiento(b, config.politicas) ?? ""));
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const caso = alertas.find(c => c.id === seleccion) ?? alertas.find(c => !alertaReconocida(c)) ?? alertas[0];

  const encabezado = <Encabezado tituloRef={tituloRef} titulo="Alertas y seguimiento"
    migas={<><Inicio /><span aria-current="page">Alertas</span></>}
    descripcion="Solicitudes activas que superaron su plazo de resolución. Reconocer una alerta no cierra la solicitud." />

  if (!caso) return <>
    {encabezado}
    <div className="card empty">
      <span className="empty-icon"><CheckCircle2 /></span>
      <strong>No hay plazos vencidos</strong>
      <p>Todas las solicitudes activas están dentro de su plazo de resolución.</p>
      <div className="empty-actions"><Button asChild variant="outline"><a href="#/resumen"><ArrowLeft /> Ir al resumen</a></Button></div>
    </div>
  </>;

  const limite = vencimiento(caso, config.politicas)!;
  const reconocida = alertaReconocida(caso);
  const historial = [{ fecha: limite, autor: "Sistema", texto: "Plazo de resolución vencido." }, ...(caso.seguimiento ?? [])].reverse();

  async function reconocer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const texto = String(new FormData(form).get("accion") ?? "");
      await actualizar(caso!.id, c => reconocerAlerta(c, texto, autor), {accion:"Seguimiento",texto});
      form.reset(); setSeleccion(caso!.id); ok(`Seguimiento registrado en la solicitud #${caso!.id}.`);
    } catch (e) { fallo(e, "No se pudo registrar el seguimiento."); }
  }

  return <>
    {encabezado}
    <div className="alerts">
      <nav className="card alert-list-card" aria-label="Alertas activas">
        <h2 className="card-title"><BellRing /> Alertas <span className="card-count">{alertas.length}</span></h2>
        <ul className="option-list alert-options">
          {alertas.map(a => <li key={a.id}>
            <button type="button" aria-pressed={a.id === caso.id} onClick={() => setSeleccion(a.id)}>
              <span><strong>#{a.id} · {a.titulo}</strong><small>Venció {fechaHora(vencimiento(a, config.politicas)!)}</small></span>
              <span className="badge" data-estado={alertaReconocida(a) ? "Cerrada" : "Crítica"}>{alertaReconocida(a) ? "Reconocida" : "Pendiente"}</span>
            </button>
          </li>)}
        </ul>
      </nav>

      <section className="card alert-card" aria-labelledby="alerta-titulo">
        <span className="eyebrow">Escalamiento único del caso</span>
        <h2 id="alerta-titulo" className="alert-title">#{caso.id} · Plazo de resolución vencido</h2>
        <p className="alert-subject">{caso.titulo}</p>
        <dl className="alert-meta">
          <div><dt>Seguimiento</dt><dd><span className="badge" data-estado={reconocida ? "Cerrada" : "Crítica"}>{reconocida ? "Reconocida" : "Pendiente de seguimiento"}</span></dd></div>
          <div><dt>Estado</dt><dd><Estado estado={caso.estado} /></dd></div>
          <div><dt>Técnico</dt><dd><Persona nombre={caso.responsable} /></dd></div>
          <div><dt>Prioridad</dt><dd><Prioridad prioridad={caso.prioridad} /></dd></div>
          <div><dt>Venció</dt><dd className="overdue"><Timer aria-hidden="true" /> {fecha(limite)}</dd></div>
        </dl>

        <form className="stack" key={caso.id} onSubmit={reconocer}>
          <Campo etiqueta={<>Acción de seguimiento <span aria-hidden="true">*</span></>}>
            <Textarea required name="accion" maxLength={1000} rows={4} placeholder="Ej.: Coordinar la atención y confirmar la disponibilidad del técnico." />
          </Campo>
          <div className="form-row">
            <Button type="submit"><CheckCircle2 /> Reconocer y guardar</Button>
            <Button asChild variant="outline"><a href={`#/solicitud/${caso.id}`}>Ver solicitud</a></Button>
          </div>
        </form>

        <div className="alert-history">
          <h3 className="card-title"><History /> Historial de seguimiento</h3>
          <ol className="timeline">{historial.map((h, i) => <li key={i}>
            <span className="timeline-dot" aria-hidden="true"><CircleDot /></span>
            <div><p className="timeline-head"><strong>{h.autor}</strong><time dateTime={h.fecha}>{fecha(h.fecha)}</time></p><p className="timeline-detail">{h.texto}</p></div>
          </li>)}</ol>
          <p className="card-foot-note">Los reconocimientos se conservan si el caso se reabre.</p>
        </div>
      </section>
    </div>
  </>;
}
