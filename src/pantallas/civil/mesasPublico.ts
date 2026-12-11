// ════════════════════════════════════════════════════════════════
// «ENCUENTRA TU MESA» (10-dic-2026): copia pública y mínima del plano de la boda civil.
// Solo nombres y número de mesa, en boda/mesas_publico (lectura pública, ver firestore.rules).
// El resto del doc "civil" (gastos, notas, etc.) sigue siendo solo de los novios.
// ════════════════════════════════════════════════════════════════
import type { PlanoCivil } from "./plano";

export type MesaPublica = { n: number; nombre: string; personas: string[] };
export type MesasPublico = { mesas: MesaPublica[] };

/** Arma la lista pública desde el plano: mesón de los novios = mesa 0, redondas con su número. */
export function armarPublico(plano: PlanoCivil | undefined, invitados: { id: number; nombre: string }[]): MesasPublico {
  if (!plano) return { mesas: [] };
  const nom = new Map(invitados.map((i) => [i.id, i.nombre.trim()]));
  const mesas: MesaPublica[] = [];
  plano.elementos.forEach((e, k) => {
    if (e.tipo !== "principal" && e.tipo !== "redonda") return;
    const personas = e.asientos
      .map((a) => (a ? (a.inv != null ? nom.get(a.inv) : a.texto?.trim()) : ""))
      .filter((x): x is string => !!x);
    if (e.tipo === "principal") mesas.push({ n: 0, nombre: "Mesa de los novios", personas });
    else {
      const n = Number((e.nombre.match(/\d+/) || [])[0]) || k;
      mesas.push({ n, nombre: `Mesa ${n}`, personas });
    }
  });
  mesas.sort((a, b) => a.n - b.n);
  return { mesas };
}

/** Quita tildes y mayúsculas para buscar «jose» y encontrar «José». */
export const normal = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
