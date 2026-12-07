"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { avanzar, crearSolicitud, agregarComentario, filtrarCasos, exportarCsv, clasificar, type Caso } from "@/lib/model";

type Solicitud = Caso;
const clave = "mesapyme.solicitudes.v1";

function leer(): Solicitud[] {
  return JSON.parse(localStorage.getItem(clave) ?? "[]");
}

export default function Portal() {
  const [casos, setCasos] = useState<Solicitud[]>([]);
  const [categoria, setCategoria] = useState("Accesos");
  const [mensaje, setMensaje] = useState("");
  const [casoAbierto, setCasoAbierto] = useState<number | null>(null);
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroPrioridad, setFiltroPrioridad] = useState("");
  const [filtroResponsable, setFiltroResponsable] = useState("");
  const visibles = filtrarCasos(casos, filtroEstado, filtroPrioridad, filtroResponsable);
  useEffect(() => {
    try { setCasos(leer()); }
    catch { setMensaje("No se pudieron cargar las solicitudes guardadas."); }
  }, []);

  function registrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    try {
      const anteriores = leer();
      const caso = crearSolicitud(String(datos.get("titulo")), String(datos.get("descripcion")),
        String(datos.get("categoria")), (anteriores[0]?.id ?? 0) + 1, new Date().toISOString());
      const nuevos = [caso, ...anteriores];
      localStorage.setItem(clave, JSON.stringify(nuevos));
      setCasos(nuevos);
      setFiltroEstado(""); setFiltroPrioridad(""); setFiltroResponsable("");
      setCasoAbierto(caso.id);
      setMensaje("Solicitud #" + caso.id + " registrada. El siguiente paso es asignar un responsable en el detalle.");
      requestAnimationFrame(() => document.getElementById("solicitudes")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      form.reset();
      setCategoria("Accesos");
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo registrar la solicitud.");
    }
  }

  function gestionar(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    const boton = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;
    try {
      const actuales = leer();
      const caso = actuales.find(item => item.id === id);
      if (!caso) throw new Error("Solicitud no encontrada.");
      const actualizado = avanzar(caso, boton.value, String(datos.get("detalle") ?? ""), String(datos.get("solucion") ?? ""));
      const nuevos = actuales.map(item => item.id === id ? actualizado : item);
      localStorage.setItem(clave, JSON.stringify(nuevos));
      setCasos(nuevos);
      setMensaje("Solicitud #" + id + " · " + actualizado.estado);
      form.reset();
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo actualizar.");
    }
  }

  function comentar(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const form = event.currentTarget;
    const datos = new FormData(form);
    try {
      const actuales = leer();
      const caso = actuales.find(item => item.id === id);
      if (!caso) throw new Error("Solicitud no encontrada.");
      const comentarios = agregarComentario(caso.comentarios ?? [], String(datos.get("autor") ?? ""), String(datos.get("comentario") ?? ""));
      const nuevos = actuales.map(item => item.id === id ? { ...item, comentarios } : item);
      localStorage.setItem(clave, JSON.stringify(nuevos));
      setCasos(nuevos); form.reset(); setMensaje("Comentario agregado a la solicitud #" + id + ".");
    } catch (error) { setMensaje(error instanceof Error ? error.message : "No se pudo guardar el comentario."); }
  }

  function priorizar(event: FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const form = event.currentTarget; const datos = new FormData(form);
    try {
      const actuales = leer(); const caso = actuales.find(item => item.id === id);
      if (!caso) throw new Error("Solicitud no encontrada.");
      const actualizado = clasificar(caso, Number(datos.get("impacto")), Number(datos.get("urgencia")), String(datos.get("motivo") ?? ""), String(datos.get("clasificador") ?? ""));
      const nuevos = actuales.map(item => item.id === id ? actualizado : item);
      localStorage.setItem(clave, JSON.stringify(nuevos)); setCasos(nuevos); form.reset();
      setMensaje("Prioridad actualizada para la solicitud #" + id + ".");
    } catch (error) { setMensaje(error instanceof Error ? error.message : "No se pudo clasificar."); }
  }

  function descargar() {
    const url = URL.createObjectURL(new Blob([exportarCsv(visibles)], { type: "text/csv;charset=utf-8" }));
    const enlace = document.createElement("a"); enlace.href = url; enlace.download = "solicitudes-mesapyme.csv"; enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main>
    <div className="page-intro"><span className="eyebrow">Portal de soporte</span><h1>Gestiona tus solicitudes</h1><p>Cuéntanos qué necesitas y sigue el avance de cada caso.</p></div>
    <div className="demo-note"><strong>Entorno de demostración</strong><p>Usa datos ficticios. Las solicitudes se guardan solo en este navegador y no se comparten con otros usuarios. Los roles y el inicio de sesión aún no están integrados.</p></div>
    <section aria-labelledby="nueva-solicitud"><div className="section-heading"><span className="step-number">1</span><div><h2 id="nueva-solicitud">Registra tu solicitud</h2><p>Describe el problema para que el equipo de soporte pueda revisarlo.</p></div></div>
      <form onSubmit={registrar}>
        <label>Asunto<Input required name="titulo" maxLength={150} placeholder="Ej.: No puedo acceder a mi correo" /><span className="field-hint">Resume el problema en una frase.</span></label>
        <div className="campo-categoria">
          <label htmlFor="categoria">Categoría</label>
          <Select name="categoria" value={categoria} onValueChange={setCategoria}>
            <SelectTrigger id="categoria"><SelectValue /></SelectTrigger>
            <SelectContent position="popper">
              <SelectItem value="Accesos">Accesos</SelectItem>
              <SelectItem value="Equipos">Equipos</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <label>Descripción<Textarea required name="descripcion" maxLength={2000} rows={4} placeholder="¿Qué ocurrió? Incluye los detalles que ayuden a entender el problema." /><span className="field-hint">Evita incluir contraseñas u otros datos sensibles.</span></label>
        <div className="form-footer"><Button type="submit">Registrar solicitud</Button><span>Después podrás consultar el caso y continuar con su atención.</span></div>
      </form>
    </section>
    <div className="status-message" role="status" aria-live="polite">{mensaje && <p>{mensaje}</p>}</div>
    <section><div className="section-heading"><span className="step-number">2</span><div><h2>Busca y sigue tus solicitudes</h2><p>Usa los filtros para encontrar un caso o revisa el listado completo.</p></div></div>
      <p className="results-count">Total: {casos.length} · Resultados: {visibles.length} · Cerradas: {casos.filter(c => c.estado === "Cerrada").length}</p>
      <div className="filtros">
        <label>Estado<select value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}><option value="">Todos</option>{["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada"].map(e => <option key={e}>{e}</option>)}</select></label>
        <label>Prioridad<select value={filtroPrioridad} onChange={e => setFiltroPrioridad(e.target.value)}><option value="">Todas</option>{["Baja", "Media", "Alta", "Crítica"].map(e => <option key={e}>{e}</option>)}</select></label>
        <label>Responsable<Input value={filtroResponsable} onChange={e => setFiltroResponsable(e.target.value)} /></label>
      </div>
      <div className="filter-actions"><Button type="button" onClick={() => { setFiltroEstado(""); setFiltroPrioridad(""); setFiltroResponsable(""); }}>Limpiar filtros</Button><Button type="button" onClick={descargar}>Exportar resultados CSV</Button></div>
    </section>
    <section id="solicitudes"><div className="section-heading"><span className="step-number">3</span><div><h2>Revisa el detalle y los próximos pasos</h2><p>Abre una solicitud para consultar su estado y continuar con la atención.</p></div></div>
      {casos.length === 0 && <div className="empty-state"><strong>Aún no hay solicitudes registradas</strong><p>Completa el formulario de arriba para crear tu primer caso.</p></div>}
      {casos.length > 0 && visibles.length === 0 && <div className="empty-state"><strong>No encontramos coincidencias</strong><p>Prueba con otros filtros o límpialos para ver todas las solicitudes.</p><Button type="button" onClick={() => { setFiltroEstado(""); setFiltroPrioridad(""); setFiltroResponsable(""); }}>Limpiar filtros</Button></div>}
      {visibles.map(caso => <details className="ticket" key={caso.id} open={casoAbierto === caso.id} onToggle={event => { if (event.currentTarget.open) setCasoAbierto(caso.id); else if (casoAbierto === caso.id) setCasoAbierto(null); }}>
        <summary><span><strong>#{caso.id} · {caso.titulo}</strong><span className="ticket-meta">{caso.categoria} · Prioridad {caso.prioridad}</span></span><span className="status-badge">{caso.estado}</span></summary>
        <p>{caso.categoria} · Prioridad {caso.prioridad}</p>
        <p>{new Date(caso.fecha).toLocaleString("es-CL")}<br />{caso.descripcion}</p>
        {caso.responsable && <p>Responsable: {caso.responsable}</p>}
        <div className="next-step"><strong>{caso.estado === "Nueva" ? "Siguiente paso: asignar responsable" : caso.estado === "Asignada" ? "Siguiente paso: iniciar la atención" : caso.estado === "En atención" ? "Siguiente paso: registrar la solución" : caso.estado === "Resuelta" ? "Siguiente paso: confirmar o reabrir" : "Solicitud cerrada"}</strong><p>{caso.estado === "Nueva" ? "Ingresa el nombre del técnico que atenderá este caso." : caso.estado === "Asignada" ? "El responsable puede iniciar la revisión de la solicitud." : caso.estado === "En atención" ? "Completa el diagnóstico y la solución aplicada." : caso.estado === "Resuelta" ? "Revisa la solución registrada y confirma el cierre o explica por qué debe reabrirse." : "La atención terminó. Puedes consultar el historial y los comentarios."}</p></div>
        {caso.estado !== "Cerrada" && <form className="action-form" key={caso.estado} onSubmit={event => gestionar(event, caso.id)}>
          {caso.estado === "Nueva" && <><label>Técnico responsable<Input required name="detalle" maxLength={100} placeholder="Nombre del responsable"/></label><Button value="Asignar">Asignar responsable</Button></>}
          {caso.estado === "Asignada" && <Button value="Atender">Iniciar atención</Button>}
          {caso.estado === "En atención" && <><label>Diagnóstico<Textarea required name="detalle" placeholder="¿Cuál fue la causa?"/></label><label>Solución aplicada<Textarea required name="solucion" placeholder="¿Qué se hizo para resolverlo?"/></label><Button value="Resolver">Registrar solución</Button></>}
          {caso.estado === "Resuelta" && <><Button value="Confirmar">Confirmar y cerrar</Button><label>Motivo de reapertura<Input name="detalle" placeholder="Completa este campo solo si necesitas reabrir"/></label><Button value="Reabrir">Reabrir solicitud</Button></>}
        </form>}
        {!!caso.historial?.length && <><h3>Historial de atención</h3><ol>{caso.historial.map((paso, i) =>
          <li key={i}>{new Date(paso.fecha).toLocaleString("es-CL")} · {paso.accion} {paso.detalle}</li>)}</ol></>}
        {!['Resuelta', 'Cerrada', 'Cancelada'].includes(caso.estado) && <details><summary>Clasificar prioridad</summary>
          <p>Escala: 1 baja, 2 media, 3 alta. La prioridad resulta de multiplicar impacto por urgencia.</p>
          <form onSubmit={event => priorizar(event, caso.id)}>
            <label>Impacto<select name="impacto" defaultValue="2"><option>1</option><option>2</option><option>3</option></select></label>
            <label>Urgencia<select name="urgencia" defaultValue="2"><option>1</option><option>2</option><option>3</option></select></label>
            <label>Autor<Input name="clasificador" required maxLength={100}/></label>
            <label>Motivo<Input name="motivo" required maxLength={500}/></label>
            <Button>Actualizar prioridad</Button>
          </form></details>}
        <h3>Conversación</h3><p className="field-hint">Agrega antecedentes o comentarios al caso cuando sea necesario.</p>
        {caso.comentarios?.length ? <ol>{caso.comentarios.map((comentario, i) => <li key={i}><strong>{comentario.autor}</strong> · {new Date(comentario.fecha).toLocaleString("es-CL")}<p>{comentario.texto}</p></li>)}</ol> : <p>Sin comentarios.</p>}
        <form onSubmit={event => comentar(event, caso.id)}>
          <label>Autor<Input required name="autor" maxLength={100}/></label>
          <label>Comentario<Textarea required name="comentario" maxLength={2000}/></label>
          <Button>Agregar comentario</Button>
        </form>

      </details>)}
    </section>
  </main>;
}
