// Boda civil → Álbum: las fotos que suben los invitados con el QR de las mesas (carpeta album-civil).
// Mientras la pestaña está abierta y a la vista, revisa cada minuto si llegaron fotos nuevas
// (una sola consulta de lista; solo pide el link de las fotos que aún no tiene).
import { useEffect, useRef, useState } from "react";
import { deleteObject, getDownloadURL, listAll, ref } from "firebase/storage";
import { stor } from "../../base/firebase";

const CARPETA = "album-civil";
type Foto = { nombre: string; url: string; t: number; mesa: string };

const datosDe = (nombre: string) => {
  const [ms, m] = nombre.split("_");
  const t = Number(ms) || 0;
  const mesa = m && /^m\d+$/.test(m) ? `Mesa ${m.slice(1)}` : "Sin mesa";
  return { t, mesa };
};
const hora = (t: number) => t ? new Date(t).toLocaleString("es-CL", { timeZone: "America/Santiago", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

export function AlbumNovios() {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const [error, setError] = useState("");
  const [grande, setGrande] = useState<Foto | null>(null);
  const [filtro, setFiltro] = useState("Todas");
  const [revisado, setRevisado] = useState<number>(0);
  const cache = useRef<Record<string, string>>({});

  const cargar = async () => {
    try {
      const r = await listAll(ref(stor, CARPETA));
      const lista = await Promise.all(r.items.map(async (it) => {
        if (!cache.current[it.name]) cache.current[it.name] = await getDownloadURL(it);
        return { nombre: it.name, url: cache.current[it.name], ...datosDe(it.name) };
      }));
      lista.sort((a, b) => b.t - a.t);
      setFotos(lista); setError(""); setRevisado(Date.now());
    } catch { setError("No se pudo cargar el álbum. Revisa la conexión."); setFotos(f => f || []); }
  };

  useEffect(() => {
    cargar();
    const id = setInterval(() => { if (document.visibilityState === "visible") cargar(); }, 60000);
    const alVolver = () => { if (document.visibilityState === "visible") cargar(); };
    document.addEventListener("visibilitychange", alVolver);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", alVolver); };
  }, []);

  const borrar = async (f: Foto) => {
    if (!window.confirm("¿Borrar esta foto del álbum? Los invitados tampoco la van a ver.")) return;
    try { await deleteObject(ref(stor, `${CARPETA}/${f.nombre}`)); setGrande(null); delete cache.current[f.nombre]; cargar(); }
    catch { alert("No se pudo borrar la foto."); }
  };

  const mesas = ["Todas", ...Array.from(new Set((fotos || []).map(f => f.mesa))).sort()];
  const vistas = (fotos || []).filter(f => filtro === "Todas" || f.mesa === filtro);
  const chip = (activo: boolean) => ({ background: activo ? "#c9956a" : "#fdf8f3", border: `1.5px solid ${activo ? "#c9956a" : "#e8d5c4"}`, color: activo ? "#fff" : "#a07855", borderRadius: 20, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ background: "#fdf8f3", border: "1px solid #e8d5c4", borderRadius: 12, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#7a5a3f" }}>{fotos ? fotos.length : "…"} <span style={{ fontSize: 13, fontWeight: 600 }}>{fotos?.length === 1 ? "foto" : "fotos"}</span></div>
          <div style={{ fontSize: 11, color: "#a07855" }}>Se actualiza sola cada minuto{revisado ? ` · revisado ${new Date(revisado).toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : ""}</div>
        </div>
        <button onClick={cargar} style={chip(false)}>↻ Actualizar ahora</button>
      </div>
      {error && <div style={{ color: "#c0392b", fontSize: 13 }}>{error}</div>}
      {mesas.length > 2 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {mesas.map(m => <button key={m} onClick={() => setFiltro(m)} style={chip(filtro === m)}>{m}</button>)}
        </div>
      )}
      {!fotos && <div style={{ color: "#a07855", fontSize: 13 }}>Cargando fotos…</div>}
      {fotos && fotos.length === 0 && <div style={{ color: "#a07855", fontSize: 13 }}>Todavía no hay fotos. Aparecen acá apenas un invitado las sube con el QR de su mesa.</div>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 6 }}>
        {vistas.map(f => (
          <button key={f.nombre} onClick={() => setGrande(f)} style={{ position: "relative", padding: 0, border: "none", background: "#e8d5c4", aspectRatio: "1", borderRadius: 8, overflow: "hidden", cursor: "pointer" }}>
            <img src={f.url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}/>
            <span style={{ position: "absolute", left: 4, bottom: 4, background: "rgba(0,0,0,.55)", color: "#fff", fontSize: 10, fontWeight: 700, borderRadius: 6, padding: "2px 6px" }}>{f.mesa}</span>
          </button>
        ))}
      </div>
      {grande && (
        <div onClick={() => setGrande(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.92)", zIndex: 9999, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: 16 }}>
          <img src={grande.url} alt="" style={{ maxWidth: "100%", maxHeight: "78vh", borderRadius: 8 }}/>
          <div style={{ color: "#fff", fontSize: 13 }}>{grande.mesa} · {hora(grande.t)}</div>
          <div onClick={e => e.stopPropagation()} style={{ display: "flex", gap: 10 }}>
            <a href={grande.url} target="_blank" rel="noreferrer" style={{ color: "#fff", border: "1px solid #ffffff88", borderRadius: 30, padding: "8px 16px", fontSize: 13, textDecoration: "none" }}>Abrir / guardar</a>
            <button onClick={() => borrar(grande)} style={{ background: "none", color: "#f5a3a3", border: "1px solid #f5a3a388", borderRadius: 30, padding: "8px 16px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Borrar</button>
          </div>
        </div>
      )}
    </div>
  );
}
