"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity, ArrowLeft, CheckCheck, CheckCircle2, ChevronRight, CircleDot, MessageCircleQuestion, Play, Search, Send,
  Timer, Undo2, UserCog, Wrench, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  IMPACTOS, URGENCIAS, agregarComentario, avanzar, clasificarYAsignar, estaVencido, politicaVigente, prioridadPor,
  registrarActividad, ultimaSolucion, vencimiento, type Caso, type Politica,
} from "@/lib/model";
import { Campo, Encabezado, Estado, Persona, Prioridad, fecha, fechaHora, iniciales, type TituloRef } from "@/components/piezas";

const ESTADOS = ["Nueva", "Asignada", "En atención", "Resuelta", "Cerrada"];

import { modificarPropia } from "@/lib/model";
const ACCIONES: Record<string, string> = {
  Editar: "Descripción modificada", Cancelar: "Solicitud cancelada", Asignar: "Responsable asignado", Atender: "Atención iniciada", Resolver: "Solución registrada", Reabrir: "Solicitud reabierta",
  Confirmar: "Cierre confirmado", Clasificar: "Clasificación y asignación", Actividad: "Actividad registrada",
};
const Obligatorio = () => <span aria-hidden="true"> *</span>;

type Panel = "Editar" | "Cancelar" | null | "clasificar" | "antecedentes" | "actividad" | "resolver";
type Props = {
  caso?: Caso; id: number; tituloRef: TituloRef; politicas: Politica[]; tecnico: boolean; admin: boolean; nombre: string;
  actualizar: (id: number, cambio: (caso: Caso) => Caso, comando: Record<string,unknown>) => Promise<Caso>; disponibles: string[]; ok: (texto: string) => void; fallo: (error: unknown, porDefecto: string) => void;
};

export function Detalle({ caso, id, tituloRef, politicas, tecnico, admin, nombre, disponibles, actualizar, ok, fallo }: Props) {
  const [panel, setPanel] = useState<Panel>(null);
  const panelRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (panel) panelRef.current?.focus(); }, [panel]);

  const lista = admin ? "#/" : "#/mis-solicitudes";
  const migas = <><a href={lista}>{admin ? "Solicitudes" : tecnico ? "Mis asignaciones" : "Mis solicitudes"}</a><ChevronRight aria-hidden="true" /><span aria-current="page">#{id}</span></>;

  if (!caso) return <>
    <Encabezado tituloRef={tituloRef} titulo="Detalle de solicitud" migas={migas} />
    <div className="card empty">
      <span className="empty-icon"><Search /></span>
      <strong>No encontramos esta solicitud</strong>
      <p>Puede que no exista, que se haya registrado en otro navegador o que no tengas acceso a ella.</p>
      <div className="empty-actions"><Button asChild variant="outline"><a href={lista}><ArrowLeft /> Volver a {admin ? "solicitudes" : "mis solicitudes"}</a></Button></div>
    </div>
  </>;

  const c = caso;
  const esSolicitante = c.solicitante === nombre;
  const indice = ESTADOS.indexOf(c.estado);
  const limite = vencimiento(c, politicas);
  const vencido = estaVencido(c, politicas);
  const politica = politicaVigente(politicas, c.prioridad, (c.historial ?? []).filter(h => h.accion === "Clasificar").at(-1)?.fecha ?? c.fecha);

  /** Aplica un cambio, avisa y cierra el panel; los errores se muestran en el aviso. */
  async function aplicar(comando: Record<string,unknown>, cambio: (caso: Caso) => Caso, mensaje: (nuevo: Caso) => string, porDefecto: string, form?: HTMLFormElement) {
    try { const nuevo = await actualizar(id, cambio, comando); ok(mensaje(nuevo)); form?.reset(); setPanel(null); }
    catch (error) { fallo(error, porDefecto); }
  }
  const datosDe = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); return new FormData(event.currentTarget); };
  const texto = (datos: FormData, campo: string) => String(datos.get(campo) ?? "");

  function comentar(event: FormEvent<HTMLFormElement>) {
    const datos = datosDe(event);
    aplicar({accion:"Comentario",texto:texto(datos,"comentario")}, x => ({ ...x, comentarios: agregarComentario(x.comentarios ?? [], nombre, texto(datos, "comentario")) }), () => "Comentario enviado.", "No se pudo enviar el comentario.", event.currentTarget);
  }

  return <>
    <Encabezado tituloRef={tituloRef} titulo="Detalle de solicitud" migas={migas} descripcion={<>#{c.id} · {c.titulo}</>} />

    <div className="detail">
      <div className="detail-main">
        {esSolicitante && (panel === "Editar" || panel === "Cancelar") && <PanelForm key={panel} titulo={panel === "Editar" ? "Editar descripción" : "Cancelar solicitud"} icono={<MessageCircleQuestion />} tituloRef={panelRef} onCerrar={() => setPanel(null)} boton={panel === "Editar" ? "Guardar descripción" : "Confirmar cancelación"} nota="El cambio quedará en el historial."
          onEnviar={e => { const d = datosDe(e); aplicar({accion:panel,texto:texto(d,"valor")}, x => modificarPropia(x, nombre, panel, texto(d, "valor")), () => "Solicitud actualizada.", "No se pudo completar el cambio."); }}>
          <Campo etiqueta={panel === "Editar" ? "Descripción" : "Motivo de cancelación"}><Textarea required name="valor" maxLength={2000} defaultValue={panel === "Editar" ? c.descripcion : ""} /></Campo>
        </PanelForm>}
        {panel === "clasificar" && <ClasificarAsignar disponibles={disponibles} caso={c} politicas={politicas} tituloRef={panelRef} onCerrar={() => setPanel(null)}
          onGuardar={(impacto, urgencia, tecnico, motivo, form) => aplicar({accion:"Clasificar",impacto,urgencia,tecnico,texto:motivo}, x => clasificarYAsignar(x, impacto, urgencia, tecnico, motivo, nombre),
            n => `Solicitud #${id}: prioridad ${n.prioridad.toLowerCase()}, asignada a ${n.responsable}.`, "No se pudo guardar la clasificación.", form)} />}

        {panel === "antecedentes" && <PanelForm titulo="Solicitar antecedentes" icono={<MessageCircleQuestion />} tituloRef={panelRef} onCerrar={() => setPanel(null)} boton={<><Send /> Enviar solicitud</>}
          nota="Se publica en la conversación y el caso queda esperando la respuesta del solicitante."
          onEnviar={e => { const d = datosDe(e); aplicar({accion:"Antecedentes",texto:texto(d,"texto")}, x => ({ ...x, comentarios: agregarComentario(x.comentarios ?? [], nombre, texto(d, "texto")) }), () => "Se pidieron antecedentes al solicitante.", "No se pudo enviar.", e.currentTarget); }}>
          <Campo etiqueta={<>¿Qué necesitas saber?<Obligatorio /></>}><Textarea required name="texto" maxLength={2000} rows={4} placeholder="Ej.: ¿Qué mensaje de error aparece y desde qué equipo ingresas?" /></Campo>
        </PanelForm>}

        {panel === "actividad" && <PanelForm titulo="Registrar actividad" icono={<Activity />} tituloRef={panelRef} onCerrar={() => setPanel(null)} boton={<><Activity /> Registrar actividad</>}
          nota="La actividad queda en el historial del caso; no cambia su estado."
          onEnviar={e => { const d = datosDe(e); aplicar({accion:"Actividad",texto:texto(d,"texto")}, x => registrarActividad(x, texto(d, "texto"), nombre), () => "Actividad registrada.", "No se pudo registrar la actividad.", e.currentTarget); }}>
          <Campo etiqueta={<>Qué se hizo<Obligatorio /></>}><Textarea required name="texto" maxLength={1000} rows={4} placeholder="Ej.: Revisé los registros del equipo y la temperatura del procesador." /></Campo>
        </PanelForm>}

        {panel === "resolver" && <PanelForm titulo="Resolver solicitud" icono={<Wrench />} tituloRef={panelRef} onCerrar={() => setPanel(null)} boton={<><Wrench /> Registrar solución</>}
          nota="El solicitante revisará la solución y podrá confirmarla o reabrir el caso."
          onEnviar={e => { const d = datosDe(e); aplicar({accion:"Resolver",diagnostico:texto(d,"diagnostico"),solucion:texto(d,"solucion")}, x => avanzar(x, "Resolver", texto(d, "diagnostico"), texto(d, "solucion")), () => `Solicitud #${id} resuelta. Queda a la espera de confirmación.`, "No se pudo registrar la solución.", e.currentTarget); }}>
          <Campo etiqueta={<>Diagnóstico<Obligatorio /></>}><Textarea required name="diagnostico" maxLength={1000} rows={3} placeholder="¿Cuál fue la causa?" /></Campo>
          <Campo etiqueta={<>Solución<Obligatorio /></>}><Textarea required name="solucion" maxLength={1000} rows={3} placeholder="¿Qué se hizo para resolverlo?" /></Campo>
        </PanelForm>}

        {c.estado === "Resuelta" && esSolicitante && <ConfirmarSolucion caso={c}
          onConfirmar={() => aplicar({accion:"Confirmar"}, x => avanzar(x, "Confirmar", ""), () => `Solicitud #${id} cerrada. ¡Gracias por confirmar!`, "No se pudo cerrar.")}
          onReabrir={(motivo, form) => {
            if (!motivo.trim()) { fallo(null, "Explica por qué el problema continúa para reabrir la solicitud."); return; }
            aplicar({accion:"Reabrir",texto:motivo}, x => avanzar(x, "Reabrir", motivo), () => `Solicitud #${id} reabierta. Soporte retomará la atención.`, "No se pudo reabrir.", form);
          }} />}

        <section className="card case-card" aria-labelledby="caso-titulo">
          <div className="case-head">
            <span className="case-id">#{c.id}</span><Estado estado={c.estado} /><Prioridad prioridad={c.prioridad} />
          </div>
          <h2 id="caso-titulo" className="case-title">{c.titulo}</h2>
          <p className="case-meta">
            <span>Solicitante: <strong>{c.solicitante ?? "Sin registro"}</strong></span>
            <span>Técnico: <strong>{c.responsable ?? "Sin asignar"}</strong></span>
            <span>{c.categoria}</span>
            <span>Registrada el {fecha(c.fecha)}</span>
          </p>
          <p className="description">{c.descripcion}</p>

          {c.estado !== "Cancelada" && <ol className="stepper" aria-label="Progreso de la solicitud">
            {ESTADOS.map((e, i) => <li key={e} className={i < indice ? "done" : i === indice ? "current" : ""} aria-current={i === indice ? "step" : undefined}>
              <span className="step-dot">{i < indice ? <CheckCheck /> : i + 1}</span><span className="step-name">{e}</span>
            </li>)}
          </ol>}
        </section>

        <section className="card" aria-labelledby="conv-titulo">
          <h2 id="conv-titulo" className="card-title">Conversación e historial</h2>
          <Hilo caso={c} admin={admin} />
          {["Cerrada", "Cancelada"].includes(c.estado)
            ? <p className="closed-note thread-closed"><CheckCircle2 /> Caso finalizado. La conversación queda disponible para consulta.</p>
            : <form className="comment-form" onSubmit={comentar}>
              <Campo etiqueta={<>Comentario<Obligatorio /></>}>
                <Textarea required name="comentario" maxLength={2000} rows={3}
                  placeholder={esSolicitante ? "Escribe un mensaje para soporte…" : "Escribe un mensaje para el solicitante…"} />
              </Campo>
              <div className="form-row"><Button type="submit"><Send /> Enviar comentario</Button><span className="field-hint">Se publica como {nombre}.</span></div>
            </form>}
        </section>
      </div>

      <aside className="detail-side">
        <section className="card actions-card" aria-labelledby="acciones-titulo">
          <h2 id="acciones-titulo" className="card-title">{admin ? "Acciones del caso" : "Estado del caso"}</h2>
          <dl className="facts">
            <div><dt>Prioridad</dt><dd><Prioridad prioridad={c.prioridad} /></dd></div>
            <div><dt>Plazo</dt><dd>{politica ? `${politica.horas} horas corridas` : "—"}</dd></div>
            <div><dt>Vence</dt><dd>{limite ? <span className={vencido ? "overdue" : undefined}>{vencido && <Timer aria-hidden="true" />}{fechaHora(limite)}</span> : "—"}</dd></div>
            <div><dt>Técnico</dt><dd><Persona nombre={c.responsable} /></dd></div>
          </dl>

          {esSolicitante && ["Nueva", "Asignada"].includes(c.estado) && <div className="actions-list">
            <Button onClick={() => setPanel("Editar")}>Editar descripción</Button>
            <Button variant="outline" onClick={() => setPanel("Cancelar")}>Cancelar solicitud</Button>
          </div>}
          {admin || tecnico ? <AccionesAdmin tecnico={tecnico} caso={c} esSolicitante={esSolicitante} panel={panel} setPanel={setPanel}
            onAtender={() => aplicar({accion:"Atender"}, x => avanzar(x, "Atender", ""), () => `Atención iniciada en la solicitud #${id}.`, "No se pudo iniciar la atención.")} />
          : <p className="actions-note">{SIGUIENTE[c.estado] ?? ""}</p>}
        </section>
      </aside>
    </div>
  </>;
}

const SIGUIENTE: Record<string, string> = {
  Nueva: "Administración revisará tu solicitud, definirá su prioridad y asignará un técnico.",
  Asignada: "Un técnico ya tiene tu caso y comenzará la atención pronto.",
  "En atención": "El técnico está trabajando en tu caso. Revisa la conversación por si necesita antecedentes.",
  Resuelta: "Soporte registró una solución. Confírmala o reabre el caso si el problema sigue.",
  Cancelada: "Solicitud cancelada por quien la registró.",
  Cerrada: "La atención terminó. El historial queda disponible para consulta.",
};

/* ---------- Acciones de soporte según el estado ---------- */

function AccionesAdmin({ tecnico, caso, esSolicitante, panel, setPanel, onAtender }: { tecnico: boolean; caso: Caso; esSolicitante: boolean; panel: Panel; setPanel: (p: Panel) => void; onAtender: () => void }) {
  const abrir = (p: Panel) => () => setPanel(panel === p ? null : p);
  const reclasificar = <Button type="button" variant="outline" className="btn-block" aria-pressed={panel === "clasificar"} onClick={abrir("clasificar")}><UserCog /> Reclasificar o reasignar</Button>;
  if (!tecnico && ["Asignada", "En atención"].includes(caso.estado)) return reclasificar;
  switch (caso.estado) {
    case "Nueva": return <div className="actions-list">
      <Button type="button" className="btn-block" aria-pressed={panel === "clasificar"} onClick={abrir("clasificar")}><UserCog /> Clasificar y asignar</Button>
      <p className="actions-note">Define impacto y urgencia, y elige el técnico que atenderá el caso.</p>
    </div>;
    case "Asignada": return <div className="actions-list">
      <Button type="button" className="btn-block" onClick={onAtender}><Play /> Iniciar atención</Button>

    </div>;
    case "En atención": return <div className="actions-list">
      <Button type="button" variant="outline" className="btn-block" aria-pressed={panel === "antecedentes"} onClick={abrir("antecedentes")}><MessageCircleQuestion /> Solicitar antecedentes</Button>
      <Button type="button" variant="outline" className="btn-block" aria-pressed={panel === "actividad"} onClick={abrir("actividad")}><Activity /> Registrar actividad</Button>
      <Button type="button" className="btn-block" aria-pressed={panel === "resolver"} onClick={abrir("resolver")}><Wrench /> Resolver solicitud</Button>

      <p className="actions-note">La resolución exige diagnóstico y solución antes de que el solicitante la confirme.</p>
    </div>;
    case "Resuelta": return <p className="actions-note">{esSolicitante ? "Revisa la solución propuesta y confírmala o reabre el caso." : `Esperando que ${caso.solicitante ?? "el solicitante"} confirme la solución o reabra el caso.`}</p>;
    default: return <p className="closed-note"><CheckCircle2 /> Atención terminada</p>;
  }
}

/* ---------- Paneles ---------- */

function PanelForm({ titulo, icono, tituloRef, nota, boton, onEnviar, onCerrar, children }: {
  titulo: string; icono: ReactNode; tituloRef: React.RefObject<HTMLHeadingElement | null>; nota: string; boton: ReactNode;
  onEnviar: (event: FormEvent<HTMLFormElement>) => void; onCerrar: () => void; children: ReactNode;
}) {
  return <section className="card panel-card" aria-labelledby="panel-titulo">
    <div className="card-head">
      <h2 id="panel-titulo" ref={tituloRef} tabIndex={-1} className="card-title">{icono} {titulo}</h2>
      <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}><X /></button>
    </div>
    <form className="stack" onSubmit={onEnviar}>
      {children}
      <div className="form-row"><Button type="submit">{boton}</Button><Button type="button" variant="outline" onClick={onCerrar}>Cancelar</Button></div>
      <p className="card-foot-note">{nota}</p>
    </form>
  </section>;
}

function ClasificarAsignar({ disponibles, caso, politicas, tituloRef, onGuardar, onCerrar }: {
  disponibles: string[]; caso: Caso; politicas: Politica[]; tituloRef: React.RefObject<HTMLHeadingElement | null>;
  onGuardar: (impacto: number, urgencia: number, tecnico: string, motivo: string, form: HTMLFormElement) => void; onCerrar: () => void;
}) {
  const [impacto, setImpacto] = useState(2);
  const [urgencia, setUrgencia] = useState(2);
  const prioridad = prioridadPor(impacto, urgencia);
  const politica = politicaVigente(politicas, prioridad, new Date().toISOString());
  const nuevoLimite = politica && new Date(new Date(caso.fecha).getTime() + politica.horas * 3600_000).toISOString();
  const tecnicos = disponibles;

  function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const datos = new FormData(event.currentTarget);
    onGuardar(impacto, urgencia, String(datos.get("tecnico") ?? ""), String(datos.get("motivo") ?? ""), event.currentTarget);
  }

  return <section className="card panel-card" aria-labelledby="clasif-titulo">
    <div className="card-head">
      <h2 id="clasif-titulo" ref={tituloRef} tabIndex={-1} className="card-title"><UserCog /> Clasificar y asignar</h2>
      <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onCerrar}><X /></button>
    </div>
    <form className="stack" onSubmit={guardar}>
      <div className="form-grid">
        <Campo etiqueta={<>Impacto<Obligatorio /></>}>
          <select value={impacto} onChange={e => setImpacto(Number(e.target.value))}>{IMPACTOS.map((t, i) => <option key={t} value={i + 1}>{i + 1} · {t}</option>)}</select>
        </Campo>
        <Campo etiqueta={<>Urgencia<Obligatorio /></>}>
          <select value={urgencia} onChange={e => setUrgencia(Number(e.target.value))}>{URGENCIAS.map((t, i) => <option key={t} value={i + 1}>{i + 1} · {t}</option>)}</select>
        </Campo>
      </div>

      <div className="calc" aria-live="polite">
        <p className="calc-title">Prioridad calculada: <Prioridad prioridad={prioridad} /></p>
        <p>Impacto × urgencia = {impacto * urgencia} · plazo de resolución: {politica ? `${politica.horas} horas` : "sin definir"}</p>
        <p className="field-hint">El vencimiento se recalcula desde la creación original{nuevoLimite ? `: ${fechaHora(nuevoLimite)}` : ""}.</p>
      </div>

      <Campo etiqueta={<>Técnico habilitado<Obligatorio /></>}>
        <select required name="tecnico" defaultValue={caso.responsable ?? ""}>
          <option value="" disabled>Elige un técnico</option>
          {tecnicos.map(t => <option key={t}>{t}</option>)}
        </select>
      </Campo>
      <Campo etiqueta={<>Motivo de clasificación o reasignación<Obligatorio /></>}>
        <Input required name="motivo" maxLength={500} placeholder="Ej.: Afecta al equipo de ventas; requiere atención especializada." autoComplete="off" />
      </Campo>
      <div className="form-row"><Button type="submit"><CheckCircle2 /> Guardar cambios</Button><Button type="button" variant="outline" onClick={onCerrar}>Volver al detalle</Button></div>
      <p className="card-foot-note">Cada cambio registra autor, fecha, valores anteriores y nuevos.</p>
    </form>
  </section>;
}

function ConfirmarSolucion({ caso, onConfirmar, onReabrir }: { caso: Caso; onConfirmar: () => void; onReabrir: (motivo: string, form: HTMLFormElement) => void }) {
  const [confirmando, setConfirmando] = useState(false);
  const solucion = ultimaSolucion(caso);
  const formRef = useRef<HTMLFormElement>(null);

  return <section className="card next-card solution-card" aria-labelledby="sol-titulo">
    <span className="eyebrow">Confirmar solución</span>
    <h2 id="sol-titulo" className="case-title">Solución propuesta por {caso.responsable ?? "soporte"}</h2>
    {solucion && <dl className="solution">
      <div><dt>Diagnóstico</dt><dd>{solucion.diagnostico}</dd></div>
      <div><dt>Solución</dt><dd>{solucion.solucion}</dd></div>
    </dl>}

    <form ref={formRef} className="stack" onSubmit={e => { e.preventDefault(); onReabrir(String(new FormData(e.currentTarget).get("motivo") ?? ""), e.currentTarget); }}>
      <Campo etiqueta="Motivo de reapertura (obligatorio solo al reabrir)">
        <Textarea name="motivo" maxLength={1000} rows={3} placeholder="Describe por qué el problema continúa…" />
      </Campo>
      {confirmando
        ? <div className="confirm-box" role="alert">
          <p><strong>¿Confirmas que el problema quedó resuelto?</strong> La solicitud se cerrará definitivamente.</p>
          <div className="form-row">
            <Button type="button" onClick={onConfirmar}><CheckCheck /> Sí, cerrar solicitud</Button>
            <Button type="button" variant="outline" onClick={() => setConfirmando(false)}>Cancelar</Button>
          </div>
        </div>
        : <div className="form-row">
          <Button type="button" onClick={() => setConfirmando(true)}><CheckCheck /> Confirmar y cerrar</Button>
          <Button type="submit" variant="outline"><Undo2 /> Reabrir solicitud</Button>
        </div>}
    </form>
    <div className="card-foot-note">
      <p>Reabrir conserva el historial y el vencimiento original.</p>
      <p>Se pedirá una confirmación antes de cerrar definitivamente.</p>
    </div>
  </section>;
}

/* ---------- Conversación e historial ---------- */

type Entrada = { fecha: string; tipo: "mensaje" | "evento"; titulo: string; texto: string };

function Hilo({ caso, admin }: { caso: Caso; admin: boolean }) {
  const entradas: Entrada[] = [
    { fecha: caso.fecha, tipo: "evento" as const, titulo: "Solicitud registrada", texto: caso.solicitante ? `Por ${caso.solicitante}` : "" },
    ...(caso.historial ?? []).map(h => ({ fecha: h.fecha, tipo: "evento" as const, titulo: ACCIONES[h.accion] ?? h.accion, texto: h.detalle })),
    ...(caso.comentarios ?? []).map(m => ({ fecha: m.fecha, tipo: "mensaje" as const, titulo: m.autor, texto: m.texto })),
    ...(admin ? (caso.seguimiento ?? []).map(s => ({ fecha: s.fecha, tipo: "evento" as const, titulo: "Seguimiento de alerta", texto: `${s.texto} · ${s.autor}` })) : []),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));

  return <ol className="thread">
    {entradas.map((e, i) => e.tipo === "mensaje"
      ? <li key={i} className="thread-msg" data-propio={e.titulo === caso.solicitante || undefined}>
        <span className="avatar" aria-hidden="true">{iniciales(e.titulo)}</span>
        <div>
          <p className="comment-meta"><strong>{e.titulo}</strong>{e.titulo === caso.solicitante && <span className="tag-mini">Solicitante</span>}<time dateTime={e.fecha}>{fecha(e.fecha)}</time></p>
          <p className="comment-text">{e.texto}</p>
        </div>
      </li>
      : <li key={i} className="thread-event">
        <span className="thread-dot" aria-hidden="true"><CircleDot /></span>
        <p><strong>{e.titulo}</strong>{e.texto && <> · <span>{e.texto}</span></>} <time dateTime={e.fecha}>{fecha(e.fecha)}</time></p>
      </li>)}
  </ol>;
}
