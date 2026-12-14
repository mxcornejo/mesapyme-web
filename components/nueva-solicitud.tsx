"use client";

import { useRef, useState, type FormEvent } from "react";
import { ChevronRight, Info, Send, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { politicaVigente, type Categoria, type Politica } from "@/lib/model";
import { Campo, Encabezado, Prioridad, fechaHora, type TituloRef } from "@/components/piezas";

const Obligatorio = () => <span aria-hidden="true"> *</span>;

/** Registro de una solicitud. La prioridad parte en Media; administración la evalúa después. */
export function NuevaSolicitud({ tituloRef, categorias, politicas, admin, onRegistrar }: {
  tituloRef: TituloRef; categorias: Categoria[]; politicas: Politica[]; admin: boolean; onRegistrar: (datos: FormData) => Promise<void>;
}) {
  const [largo, setLargo] = useState(0);
  const [categoria, setCategoria] = useState(categorias[0]?.nombre ?? "");
  const volver = admin ? "#/" : "#/mis-solicitudes";
  const inicial = politicaVigente(politicas, "Media", new Date().toISOString());
  const vence = inicial && fechaHora(new Date(Date.now() + inicial.horas * 3600_000).toISOString());
  const enCurso = useRef(false);
  const [enviando, setEnviando] = useState(false);
  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enCurso.current) return;
    enCurso.current = true;
    setEnviando(true);
    try {
      await onRegistrar(new FormData(event.currentTarget));
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }

  const encabezado = <Encabezado tituloRef={tituloRef} titulo="Nueva solicitud"
    migas={<><a href="#/">Inicio</a><ChevronRight aria-hidden="true" /><a href={volver}>{admin ? "Solicitudes" : "Mis solicitudes"}</a><ChevronRight aria-hidden="true" /><span aria-current="page">Nueva</span></>}
    descripcion="Cuéntanos qué ocurre. Los campos con * son obligatorios." />

  if (!categorias.length) return <>
    {encabezado}
    <div className="card empty">
      <span className="empty-icon"><Settings2 /></span>
      <strong>No hay categorías activas</strong>
      <p>Administración debe activar al menos una categoría antes de registrar solicitudes.</p>
    </div>
  </>;

  return <>
    {encabezado}
    <form className="card form-card new-card" onSubmit={enviar}>
      <Campo etiqueta={<>Título<Obligatorio /></>} ayuda="Resume el problema en una frase.">
        <Input required name="titulo" maxLength={150} placeholder="Ej.: No puedo acceder al correo corporativo" autoComplete="off" />
      </Campo>

      <div className="form-grid">
        <Campo etiqueta={<>Categoría<Obligatorio /></>} ayuda={categorias.find(c => c.nombre === categoria)?.descripcion}>
          <select required name="categoria" value={categoria} onChange={e => setCategoria(e.target.value)}>
            {categorias.map(c => <option key={c.nombre} value={c.nombre}>{c.nombre}</option>)}
          </select>
        </Campo>
        <div className="initial-priority">
          <span className="field-label">Prioridad inicial</span>
          <p className="initial-value"><Prioridad prioridad="Media" /><span>· plazo inicial: {inicial ? `${inicial.horas} horas` : "sin definir"}</span></p>
          <span className="field-hint">Administración evaluará el impacto y la urgencia.</span>
        </div>
      </div>

      <Campo etiqueta={<>Descripción<Obligatorio /></>}>
        <Textarea required name="descripcion" maxLength={2000} rows={7} onChange={e => setLargo(e.target.value.length)}
          placeholder="Ej.: Desde esta mañana aparece un error al ingresar." />
        <span className="field-row">
          <span className="field-hint">Describe qué ocurrió y cómo afecta tu trabajo. No incluyas contraseñas.</span>
          <span className="field-hint counter">{largo} / 2000</span>
        </span>
      </Campo>

      <div className="form-actions form-actions-start">
        <Button type="submit" disabled={enviando} aria-busy={enviando}>
          <Send /> {enviando ? "Registrando…" : "Registrar solicitud"}
        </Button>
        <span className="sr-only" role="status">{enviando ? "Registro en curso" : ""}</span>
        <Button asChild variant="outline"><a href={volver}>Cancelar</a></Button>
      </div>
      <p className="card-foot-note note-icon"><Info aria-hidden="true" />
        Al registrar, la solicitud recibe un número, queda en estado Nueva y con fecha de vencimiento{vence ? ` (${vence})` : ""}.</p>
    </form>
  </>;
}
