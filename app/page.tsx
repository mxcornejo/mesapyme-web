"use client";

import { api, cargar, guardarCambios, remoto } from "@/lib/remoto";
import { TECNICOS } from "@/components/piezas";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle, BellRing, CheckCircle2, ChevronRight, ClipboardList, Download, Inbox, LayoutDashboard, LifeBuoy, LogOut,
  Plus, RotateCcw, Search, Settings2, ShieldCheck, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { avanzar, crearSolicitud, agregarComentario, filtrarCasos, exportarCsv, clasificar, type Caso } from "@/lib/model";
import {
  Encabezado, Estado, Persona, Prioridad, descargarCsv, fecha, fechaCorta, iniciales, guardar, guardarConfig, guardarSesion,
  ir, leer, leerConfig, leerSesion, NOMBRES, type Configuracion, type Rol, type Sesion, type TituloRef,
} from "@/components/piezas";
import { MisSolicitudes } from "@/components/mis-solicitudes";
import { NuevaSolicitud } from "@/components/nueva-solicitud";
import { Detalle } from "@/components/detalle";
import { Acceso, Alertas, Configuraciones, Resumen, SinPermiso, alertasPendientes } from "@/components/vistas-admin";

/* ---------- Datos y utilidades ---------- */

type Aviso = { texto: string; tipo: "ok" | "error" } | null;
type Vista = { nombre: "lista" | "nueva" | "acceso" | "resumen" | "categorias" | "alertas" } | { nombre: "detalle"; id: number };

const ESTADOS = ["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada", "Cancelada"];
const PRIORIDADES = ["Baja", "Media", "Alta", "Crítica"];
const RUTAS: Record<string, Vista["nombre"]> = { "#/mis-solicitudes": "lista", "#/nueva": "nueva", "#/acceso": "acceso", "#/resumen": "resumen", "#/categorias": "categorias", "#/alertas": "alertas" };
const SOLO_ADMIN = ["resumen", "categorias", "alertas"];
const TITULOS: Record<string, string> = { resumen: "Resumen de soporte", categorias: "Categorías y plazos", alertas: "Alertas y seguimiento" };

function leerVista(): Vista {
  const hash = window.location.hash;
  if (RUTAS[hash]) return { nombre: RUTAS[hash] } as Vista;
  const m = hash.match(/^#\/solicitud\/(\d+)$/);
  return m ? { nombre: "detalle", id: Number(m[1]) } : { nombre: "lista" };
}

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
  c3 = { ...c3, comentarios: agregarComentario(c3.comentarios ?? [], "Diego Soto", "Revisé los registros del equipo. ¿Me indicas qué planillas abres cuando ocurre y su tamaño aproximado?", hace(1, -2)) };
  let c4: Caso = crearSolicitud("Restablecer la contraseña del sistema de ventas", "La cuenta quedó bloqueada tras varios intentos y no puedo emitir boletas.", "Accesos", 4, hace(0, 5));
  c4 = clasificar(c4, 3, 3, "Bloquea la emisión de boletas", "Camila Rojas", hace(0, 4));
  c4 = avanzar(c4, "Asignar", "Camila Rojas", "", hace(0, 3));
  const c5 = crearSolicitud("No puedo ingresar al correo corporativo", "Al iniciar sesión aparece el mensaje “credenciales inválidas”, aunque la contraseña es correcta.", "Accesos", 5, hace(0, 1));
  // Ana Pérez es la identidad de demostración del rol Solicitante.
  const de = (caso: Caso, solicitante: string): Caso => ({ ...caso, solicitante });
  return [de(c5, "Ana Pérez"), de(c4, "Marta Gil"), de(c3, "Ana Pérez"), de(c2, "Ana Pérez"), de(cerrado, "Luis Muñoz")];
}

/* ---------- Portal ---------- */

export default function Portal() {
  const [casos, setCasos] = useState<Caso[]>([]);
  const [config, setConfig] = useState<Configuracion | null>(null);
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [listo, setListo] = useState(false);
  const [vista, setVista] = useState<Vista>({ nombre: "lista" });
  const [aviso, setAviso] = useState<Aviso>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const primeraVista = useRef(true);

  const ok = (texto: string) => setAviso({ texto, tipo: "ok" });
  const fallo = (error: unknown, porDefecto: string) => setAviso({ texto: error instanceof Error ? error.message : porDefecto, tipo: "error" });

  const [personal,setPersonal]=useState<{id:number,nombre:string}[]>([]);
  const [errorAcceso,setErrorAcceso]=useState("");
  const lectura=useRef(0);
  async function refrescar(){
    const n=++lectura.current;
    const datos=await cargar();
    if(n===lectura.current){
      setConfig(datos.config);setPersonal(datos.tecnicos);setSesion(datos.usuario);setCasos(datos.casos);
      setErrorAcceso("");setListo(true);
    }
    return datos.casos;
  }
  useEffect(() => {
    if(remoto){
      const sincronizar=()=>refrescar().catch(error=>{
        setSesion(null);setCasos([]);setConfig(null);setErrorAcceso(error.message);setListo(true);
      });
      const cambiar=()=>{setVista(leerVista());void sincronizar();};
      cambiar();
      window.addEventListener("hashchange",cambiar);
      const timer=setInterval(sincronizar,30000);
      return ()=>{clearInterval(timer);window.removeEventListener("hashchange",cambiar);};
    }
    setConfig(leerConfig()); setSesion(leerSesion());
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
  }, [vista, sesion]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  /** Lee lo guardado, aplica el cambio al caso y persiste. */
  async function actualizar(id: number, cambio: (caso: Caso) => Caso, comando: Record<string,unknown>) {
    if(remoto){
      const caso=casos.find(c=>c.id===id);
      if(!caso)throw new Error("Caso no disponible.");
      if(comando.accion==="Seguimiento")await api("alertas/"+id,comando);
      else await api("solicitudes/"+id,{...comando,version:caso.version,tecnico:personal.find(t=>t.nombre===comando.tecnico)?.id});
      const actualizado=(await refrescar()).find(c=>c.id===id);
      if(!actualizado)throw new Error("Actualiza la bandeja.");
      return actualizado;
    }
    const actuales = leer();
    const caso = actuales.find(item => item.id === id);
    if (!visible(caso) || !caso) throw new Error("Solicitud no encontrada.");
    const nuevo = cambio(caso);
    const nuevos = actuales.map(item => item.id === id ? nuevo : item);
    guardar(nuevos); setCasos(nuevos);
    return nuevo;
  }

  async function registrar(datos: FormData) {
    if(remoto){
      const categoria=config?.categorias.find(c=>c.nombre===datos.get("categoria"))?.id;
      const {id}=await api("solicitudes",{titulo:datos.get("titulo"),descripcion:datos.get("descripcion"),categoria});
      setListo(false);
      ir("#/solicitud/"+id);
      ok("Solicitud #"+id+" registrada.");
      return;
    }
    const anteriores = leer();
    const activas = (config?.categorias ?? []).filter(c => c.activa).map(c => c.nombre);
    const siguiente = Math.max(0, ...anteriores.map(c => c.id)) + 1;
    const caso: Caso = { ...crearSolicitud(String(datos.get("titulo")), String(datos.get("descripcion")),
      String(datos.get("categoria")), siguiente, new Date().toISOString(), activas), solicitante: nombre };
    const nuevos = [caso, ...anteriores];
    guardar(nuevos); setCasos(nuevos);
    ok(`Solicitud #${caso.id} registrada. El siguiente paso es asignar un responsable.`);
    ir(`#/solicitud/${caso.id}`);
  }

  function cargarEjemplos() {
    if (leer().length > 0) {
      fallo(new Error("Ya existen solicitudes guardadas. No se reemplazarán con ejemplos."), "No se pudieron cargar ejemplos.");
      return;
    }
    const datos = ejemplos();
    guardar(datos); setCasos(datos);
    ok("Se cargaron 5 solicitudes de ejemplo con datos ficticios.");
  }

  async function guardarConfiguracion(nueva: Configuracion, mensaje: string) {
    if(remoto && config){await guardarCambios(config,nueva);await refrescar();ok(mensaje);return;}
    guardarConfig(nueva); setConfig(nueva); ok(mensaje);
  }

  function ingresar(rol: Rol, tecnico?: string) {
    const nueva = { rol, tecnico }; guardarSesion(nueva); setSesion(nueva);
    ok(`Ingresaste como ${rol.toLowerCase()}.`);
    ir(rol === "Administrador" ? "#/resumen" : "#/mis-solicitudes");
  }

  function salir() {
    if(remoto){api("salir",{}).then(r=>window.location.assign(r.url)).catch(e=>fallo(e,"No se pudo salir."));return;}
    guardarSesion(null); setSesion(null); ir("#/acceso");
  }

  const admin = sesion?.rol === "Administrador";
  const tecnico = sesion?.rol === "Técnico";
  const nombre = sesion?.nombre ?? (tecnico ? sesion.tecnico! : sesion ? NOMBRES[sesion.rol] : "");
  /** El solicitante solo accede a las solicitudes que registró. */
  const visible = (caso?: Caso) => caso && (admin || (tecnico ? caso.responsable === nombre : caso.solicitante === nombre)) ? caso : undefined;
  const seccion = vista.nombre === "detalle" ? "lista" : vista.nombre;
  const abiertas = casos.filter(c => !["Cancelada", "Cerrada"].includes(c.estado) && visible(c)).length;
  const [, actualizarReloj] = useState(0);
  useEffect(() => {
    if (!admin) return;
    const timer = setInterval(() => actualizarReloj(n => n + 1), 30000);
    return () => clearInterval(timer);
  }, [admin]);
  const pendientes = admin && config ? alertasPendientes(casos, config) : 0;
  const actual = (nombre: string) => seccion === nombre ? "page" as const : undefined;

  function contenido() {
    if(remoto && listo && !sesion)return <section className="card auth-card"><h1>Acceso a MesaPyme</h1><p role="status">{errorAcceso}</p><Button asChild><a href="/api/mesa/login">Ingresar con Microsoft</a></Button></section>;
    if (!listo || !config) return <div className="loading" aria-busy="true" aria-label="Cargando" />;
    if (!sesion) return <Acceso tituloRef={tituloRef} onIngresar={ingresar} />;
    if (vista.nombre === "nueva" && (admin || tecnico)) return <SinPermiso tituloRef={tituloRef} titulo="Nueva solicitud" />;
    if (SOLO_ADMIN.includes(vista.nombre) && !admin) return <SinPermiso tituloRef={tituloRef} titulo={TITULOS[vista.nombre]} />;
    switch (vista.nombre) {
      case "resumen": return <Resumen casos={casos} config={config} tituloRef={tituloRef} />;
      case "categorias": return <Configuraciones config={config} tituloRef={tituloRef} onGuardar={guardarConfiguracion} fallo={fallo} />;
      case "alertas": return <Alertas casos={casos} config={config} tituloRef={tituloRef} autor={sesion.rol} actualizar={actualizar} ok={ok} fallo={fallo} />;
      case "nueva": return <NuevaSolicitud tituloRef={tituloRef} categorias={config.categorias.filter(c => c.activa)} politicas={config.politicas} admin={admin} onRegistrar={datos => { return registrar(datos).catch(e=>fallo(e,"No se pudo registrar la solicitud.")); }} />;
      case "detalle": return <Detalle disponibles={remoto ? personal.map(t=>t.nombre) : TECNICOS} tecnico={tecnico} key={vista.id} caso={visible(casos.find(c => c.id === vista.id))} id={vista.id} tituloRef={tituloRef} politicas={config.politicas} admin={admin} nombre={nombre} actualizar={actualizar} ok={ok} fallo={fallo} />;
      default: return admin || tecnico
        ? <Listado tecnico={tecnico} casos={tecnico ? casos.filter(visible) : casos} tituloRef={tituloRef} onEjemplos={cargarEjemplos} />
        : <MisSolicitudes casos={casos} nombre={nombre} tituloRef={tituloRef} onEjemplos={cargarEjemplos} />;
    }
  }

  return <div className="app">
    <a className="skip-link" href="#contenido">Saltar al contenido</a>

    <aside className="sidebar">
      <a className="brand" href={sesion ? "#/" : "#/acceso"} aria-label="MesaPyme, ir al inicio">
        <span className="brand-mark"><LifeBuoy /></span>
        <span><strong>MesaPyme</strong><small>Soporte para tu equipo</small></span>
      </a>
      {sesion && <nav className="side-nav" aria-label="Principal">
        {admin && <a href="#/resumen" aria-current={actual("resumen")}><LayoutDashboard /> Resumen</a>}
        <a href={admin ? "#/" : "#/mis-solicitudes"} aria-current={actual("lista")}><Inbox /> {admin ? "Solicitudes" : tecnico ? "Mis asignaciones" : "Mis solicitudes"} {listo && abiertas > 0 && <span className="count" aria-label={`${abiertas} abiertas`}>{abiertas}</span>}</a>
        {!admin && !tecnico && <a href="#/nueva" aria-current={actual("nueva")}><Plus /> Nueva solicitud</a>}
        {admin && <>
          <span className="side-group">Administración</span>
          <a href="#/categorias" aria-current={actual("categorias")}><Settings2 /> Categorías y plazos</a>
          <a href="#/alertas" aria-current={actual("alertas")}><BellRing /> Alertas {pendientes > 0 && <span className="count count-alert" aria-label={`${pendientes} pendientes`}>{pendientes}</span>}</a>
        </>}
      </nav>}
      {sesion ? <div className="side-user">
        <span className="avatar" aria-hidden="true">{iniciales(nombre)}</span>
        <span className="side-user-name"><strong>{sesion.rol}</strong><small>{remoto ? nombre : admin ? "Cuenta demo" : `${nombre} · demo`}</small></span>
        <button type="button" className="icon-btn" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={salir}><LogOut /></button>
      </div>
      : remoto ? null : <div className="side-note">
        <span className="side-note-title"><ShieldCheck /> Modo demostración</span>
        <p>El acceso y los roles son simulados. Los datos se guardan en este navegador.</p>
      </div>}
    </aside>

    <main id="contenido" className="content">
      {contenido()}
      <footer className="site-footer">{remoto ? "MesaPyme · Portal de soporte" : "MesaPyme · Prototipo académico con datos ficticios guardados en este navegador"}</footer>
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

function Listado({ casos, tituloRef, onEjemplos, tecnico }: { tecnico: boolean; casos: Caso[]; tituloRef: TituloRef; onEjemplos: () => void }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [responsable, setResponsable] = useState("");
  const q = busqueda.trim().replace(/^#/, "").toLocaleLowerCase("es-CL");
  const visibles = filtrarCasos(casos, estado, prioridad, responsable)
    .filter(c => !q || String(c.id) === q || c.titulo.toLocaleLowerCase("es-CL").includes(q));
  const hayFiltros = !!(busqueda || estado || prioridad || responsable);
  const limpiar = () => { setBusqueda(""); setEstado(""); setPrioridad(""); setResponsable(""); };

  const descargar = () => descargarCsv(exportarCsv(visibles), "solicitudes-mesapyme.csv");

  const resumen = [
    { label: "Abiertas", valor: casos.filter(c => !["Cancelada", "Cerrada"].includes(c.estado)).length, nota: "Aún en curso" },
    { label: "Alta prioridad", valor: casos.filter(c => !["Cancelada", "Cerrada"].includes(c.estado) && (c.prioridad === "Alta" || c.prioridad === "Crítica")).length, nota: "Alta o crítica, abiertas" },
    { label: "Por confirmar", valor: casos.filter(c => c.estado === "Resuelta").length, nota: "Esperan tu confirmación" },
    { label: "Cerradas", valor: casos.filter(c => c.estado === "Cerrada").length, nota: "Atención terminada" },
  ];

  return <>
    <Encabezado tituloRef={tituloRef} titulo={tecnico ? "Mis asignaciones" : "Solicitudes"} migas={<span>Inicio</span>}
      descripcion="Consulta las solicitudes y sigue su atención hasta el cierre."
      acciones={<>
        <Button type="button" variant="outline" onClick={descargar}><Download /> Exportar CSV</Button>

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
        <p>Las solicitudes aparecerán aquí cuando estén disponibles.</p>
        <div className="empty-actions">

          {!remoto && !tecnico && <Button type="button" variant="outline" onClick={onEjemplos}>Cargar ejemplos</Button>}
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
