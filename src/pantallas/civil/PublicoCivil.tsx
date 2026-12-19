// ════════════════════════════════════════════════════════════════
// PÁGINAS PÚBLICAS DE LA BODA CIVIL (10-dic-2026), las que abren los QR impresos (10×15 cm):
//  · ?tumesa=1           → «Encuentra tu mesa»: buscas tu nombre y te dice tu mesa y con quién.
//  · ?mesa=N&ver=album   → álbum para todos: suben sus fotos y ven las de todos.
// Mismo estilo que la invitación del civil (salvia, marfil, Cinzel / Cormorant / Pinyon Script).
// ════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { listAll, ref, uploadBytes } from "firebase/storage";
import { db, stor } from "../../base/firebase";
import { MesasPublico, MesaPublica, normal } from "./mesasPublico";

const C = { bosque: "#3f4a36", salvia: "#7f8c6c", salviaOsc: "#5d694e", marfil: "#f8f6f0", crema: "#efe9dc", lino: "#e4e0d4", tinta: "#2c3027", suave: "#8a8d80" };
const F = { grabado: '"Cinzel","Trajan Pro",serif', texto: '"Cormorant Garamond",Georgia,serif', mano: '"Pinyon Script","Snell Roundhand",cursive', palo: '"Montserrat","Avenir Next",sans-serif' };

function Fuentes() {
  useEffect(() => {
    if (document.getElementById("fuentes-civil")) return;
    const l = document.createElement("link"); l.id = "fuentes-civil"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@400&family=Cormorant+Garamond:wght@400;500;600&family=Montserrat:wght@400;500&family=Pinyon+Script&display=swap";
    document.head.appendChild(l);
  }, []);
  return null;
}

function Hoja({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", background: `radial-gradient(120% 70% at 50% 0%, #fbfaf5 0%, ${C.marfil} 45%, ${C.crema} 100%)`, color: C.tinta, fontFamily: F.texto, padding: "28px 18px 48px" }}>
      <Fuentes/>
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <div style={{ textAlign: "center", fontFamily: F.grabado, letterSpacing: ".14em", fontSize: 18, color: C.bosque }}>D <span style={{ color: C.salvia }}>|</span> C</div>
        {children}
        <div style={{ textAlign: "center", marginTop: 34, fontFamily: F.grabado, fontSize: 11, letterSpacing: ".22em", color: C.salviaOsc, textTransform: "uppercase" }}>
          Diego <span style={{ fontFamily: F.mano, fontSize: 18, letterSpacing: 0, textTransform: "none" }}>&amp;</span> Camila · 18 · 12 · 2026
        </div>
      </div>
    </div>
  );
}

const Divisor = () => (
  <svg viewBox="0 0 200 20" style={{ width: 150, display: "block", margin: "10px auto 14px", color: C.salvia }} aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth=".8" strokeLinecap="round"><path d="M20 10 H84"/><path d="M116 10 H180"/><path d="M100 4 L106 10 L100 16 L94 10 Z"/><circle cx="88" cy="10" r="1.2"/><circle cx="112" cy="10" r="1.2"/></g>
  </svg>
);

// Datos para transferir un regalo (al final de «Encuentra tu mesa»).
const CUENTA: [string, string][] = [
  ["Nombre", "Camila Belen Riquelme Navarrete"], ["RUT", "20.550.178-9"], ["Banco", "Banco Santander"],
  ["Tipo de cuenta", "Cuenta Vista"], ["N° de cuenta", "0 070 33 64304 1"], ["Correo", "c.riquelmen20@gmail.com"],
];
export function Regalo() {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    const t = CUENTA.map(([k, v]) => `${k}: ${v}`).join("\n");
    try { await navigator.clipboard.writeText(t); }
    catch { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); }
    setCopiado(true); setTimeout(() => setCopiado(false), 2500);
  };
  return (
    <div style={{ marginTop: 34, textAlign: "center" }}>
      <Divisor/>
      <div style={{ fontFamily: F.mano, fontSize: 34, color: C.salviaOsc, lineHeight: 1.15 }}>Un regalo</div>
      <div style={{ fontSize: 18, fontWeight: 500, margin: "6px auto 14px", maxWidth: 400 }}>Tu compañía es nuestro mejor regalo. Si además quieres hacernos un presente, puedes transferir a:</div>
      <div style={{ background: "#fffdf8", border: `1px solid ${C.salvia}66`, borderRadius: 10, padding: "14px 18px", textAlign: "left" }}>
        {CUENTA.map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: `1px solid ${C.lino}` }}>
            <span style={{ fontFamily: F.palo, fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: C.suave, paddingTop: 4 }}>{k}</span>
            <span style={{ fontSize: 18, fontWeight: 600, textAlign: "right", wordBreak: "break-word" }}>{v}</span>
          </div>
        ))}
        <button onClick={copiar} style={{ display: "block", width: "100%", marginTop: 12, padding: "12px", background: C.salviaOsc, color: C.marfil, border: "none", borderRadius: 30, fontFamily: F.palo, fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", cursor: "pointer" }}>
          {copiado ? "¡Datos copiados!" : "Copiar datos"}
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────── Encuentra tu mesa ───────────────────────────
export function TuMesa() {
  const [datos, setDatos] = useState<MesasPublico | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [elegido, setElegido] = useState<{ nombre: string; mesa: MesaPublica } | null>(null);
  useEffect(() => { getDoc(doc(db, "boda", "mesas_publico")).then((s) => setDatos((s.data() as MesasPublico) || { mesas: [] })).catch(() => setError(true)); }, []);

  const todos = useMemo(() => (datos?.mesas || []).flatMap((m) => m.personas.map((p) => ({ nombre: p, mesa: m })))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")), [datos]);
  const lista = useMemo(() => { const t = normal(q); return t ? todos.filter((x) => normal(x.nombre).split(/\s+/).some((w) => w.startsWith(t)) || normal(x.nombre).includes(t)) : todos; }, [q, todos]);

  if (elegido) {
    const { nombre, mesa } = elegido; const otros = mesa.personas.filter((p) => p !== nombre);
    return (
      <Hoja>
        <div style={{ textAlign: "center", marginTop: 18 }}>
          <div style={{ fontFamily: F.mano, fontSize: 40, color: C.salviaOsc, lineHeight: 1.1 }}>Hola, {nombre.split(" ")[0]}</div>
          <div style={{ fontFamily: F.palo, fontSize: 11, letterSpacing: ".2em", textTransform: "uppercase", color: C.suave, marginTop: 10 }}>Te sentamos en la</div>
          <div style={{ margin: "14px auto 0", width: 210, padding: "18px 10px 22px", border: `1px solid ${C.salvia}66`, borderRadius: 6, background: "#fffdf8", boxShadow: `0 18px 40px -26px ${C.bosque}` }}>
            {mesa.n === 0
              ? <div style={{ fontFamily: F.grabado, fontSize: 24, color: C.bosque, lineHeight: 1.3, padding: "10px 0" }}>Mesa de<br/>los novios</div>
              : <><div style={{ fontFamily: F.mano, fontSize: 38, color: C.salviaOsc, lineHeight: 1 }}>Mesa</div>
                 <div style={{ fontFamily: F.grabado, fontSize: 104, color: C.bosque, lineHeight: .95 }}>{mesa.n}</div></>}
          </div>
          {otros.length > 0 && <>
            <Divisor/>
            <div style={{ fontFamily: F.grabado, fontSize: 13, letterSpacing: ".16em", textTransform: "uppercase", color: C.bosque }}>Compartes mesa con</div>
            <div style={{ fontSize: 20, lineHeight: 1.55, marginTop: 8, fontWeight: 500 }}>{otros.map((o) => <div key={o}>{o}</div>)}</div>
          </>}
          <button onClick={() => { setElegido(null); setQ(""); window.scrollTo({ top: 0 }); }}
            style={{ marginTop: 26, background: "transparent", border: `1px solid ${C.salviaOsc}`, color: C.salviaOsc, borderRadius: 30, padding: "11px 22px", fontFamily: F.palo, fontSize: 12, letterSpacing: ".12em", textTransform: "uppercase", cursor: "pointer" }}>
            Buscar a otra persona
          </button>
        </div>
        <Regalo/>
      </Hoja>
    );
  }

  return (
    <Hoja>
      <div style={{ textAlign: "center", marginTop: 10 }}>
        <div style={{ fontFamily: F.mano, fontSize: 42, color: C.salviaOsc, lineHeight: 1.15 }}>Bienvenidos</div>
        <h1 style={{ fontFamily: F.grabado, fontWeight: 400, fontSize: 26, letterSpacing: ".14em", color: C.bosque, margin: "4px 0 0", textTransform: "uppercase" }}>Encuentra tu mesa</h1>
        <Divisor/>
        <div style={{ fontSize: 19, fontWeight: 500 }}>Escribe tu nombre o búscalo en la lista.</div>
      </div>
      <input id="buscar-nombre" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tu nombre…" autoComplete="off"
        style={{ width: "100%", boxSizing: "border-box", marginTop: 18, padding: "15px 18px", fontSize: 19, fontFamily: F.texto, color: C.tinta, background: "#fffdf8",
          border: `1px solid ${C.salvia}88`, borderRadius: 40, outline: "none" }}/>
      <div style={{ marginTop: 14 }}>
        {error && <div style={{ textAlign: "center", color: "#8a3b2e", fontSize: 17 }}>No pudimos cargar las mesas. Revisa tu conexión y vuelve a abrir el código.</div>}
        {!datos && !error && <div style={{ textAlign: "center", color: C.suave, fontSize: 17 }}>Cargando…</div>}
        {datos && lista.length === 0 && <div style={{ textAlign: "center", color: C.suave, fontSize: 17, marginTop: 10 }}>No encontramos «{q}». Prueba solo con tu nombre o tu apellido.</div>}
        {lista.map((x) => (
          <button key={x.nombre + x.mesa.n} onClick={() => { setElegido(x); window.scrollTo({ top: 0 }); }}
            style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "13px 16px", marginBottom: 8, background: "#fffdf8",
              border: `1px solid ${C.lino}`, borderRadius: 14, cursor: "pointer", textAlign: "left", fontFamily: F.texto, color: C.tinta }}>
            <span style={{ fontSize: 19, fontWeight: 500 }}>{x.nombre}</span>
            <span style={{ fontFamily: F.grabado, fontSize: 12, letterSpacing: ".12em", color: C.salviaOsc, whiteSpace: "nowrap" }}>{x.mesa.n === 0 ? "NOVIOS" : `MESA ${x.mesa.n}`} ›</span>
          </button>
        ))}
      </div>
      <Regalo/>
    </Hoja>
  );
}

// ─────────────────────────── Álbum para todos ───────────────────────────
const CARPETA = "album-civil";
const urlPublica = (ruta: string) => `https://firebasestorage.googleapis.com/v0/b/${stor.app.options.storageBucket}/o/${encodeURIComponent(ruta)}?alt=media`;

function comprimir(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const r = Math.min(1600 / img.naturalWidth, 1600 / img.naturalHeight, 1);
      const cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth * r); cv.height = Math.round(img.naturalHeight * r);
      cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
      cv.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo preparar la foto"))), "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Ese archivo no es una foto")); };
    img.src = url;
  });
}

export function AlbumCivil({ mesa, onVolver }: { mesa?: number; onVolver?: () => void }) {
  const [fotos, setFotos] = useState<{ url: string; nombre: string }[] | null>(null);
  const [estado, setEstado] = useState("");
  const [grande, setGrande] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const [mostrar, setMostrar] = useState(60);
  const [prog, setProg] = useState<{ hechas: number; total: number } | null>(null);

  const cargar = async () => {
    try {
      const r = await listAll(ref(stor, CARPETA));
      const items = r.items.sort((a, b) => b.name.localeCompare(a.name));
      setFotos(items.map((it) => ({ url: urlPublica(it.fullPath), nombre: it.name })));
    } catch { setFotos([]); setEstado("No pudimos cargar el álbum. Revisa tu conexión."); }
  };
  useEffect(() => { cargar(); }, []);

  // Subida masiva: de 3 en 3, con avance. Si falla una, se reintenta una vez y se sigue con las demás.
  const subir = async (lista: FileList | null) => {
    if (!lista?.length || prog) return;
    const arr = Array.from(lista).filter((f) => f.type.startsWith("image/"));
    if (!arr.length) return;
    let ok = 0, hechas = 0, sig = 0; setEstado(""); setProg({ hechas: 0, total: arr.length });
    const una = async (f: File) => {
      const b = await comprimir(f);
      await uploadBytes(ref(stor, `${CARPETA}/${Date.now()}_${mesa ? "m" + mesa : "x"}_${Math.random().toString(36).slice(2, 7)}.jpg`), b, { contentType: "image/jpeg" });
    };
    const trabajador = async () => {
      while (sig < arr.length) {
        const f = arr[sig++];
        try { await una(f); ok++; } catch { try { await una(f); ok++; } catch { /* sigue */ } }
        hechas++; setProg({ hechas, total: arr.length });
      }
    };
    await Promise.all([trabajador(), trabajador(), trabajador()]);
    setProg(null);
    setEstado(ok === arr.length ? `¡Listo! ${ok === 1 ? "Tu foto ya está" : `Tus ${ok} fotos ya están`} en el álbum.` : `Se subieron ${ok} de ${arr.length}. Vuelve a elegir las que faltaron.`);
    if (input.current) input.current.value = "";
    cargar();
  };

  return (
    <Hoja>
      {onVolver && <button onClick={onVolver} style={{ background: "none", border: "none", color: C.salviaOsc, fontFamily: F.palo, fontSize: 12, letterSpacing: ".12em", cursor: "pointer", padding: 0, marginTop: -22 }}>‹ VOLVER</button>}
      <div style={{ textAlign: "center", marginTop: 10 }}>
        <div style={{ fontFamily: F.mano, fontSize: 42, color: C.salviaOsc, lineHeight: 1.15 }}>Nuestro álbum</div>
        <h1 style={{ fontFamily: F.grabado, fontWeight: 400, fontSize: 22, letterSpacing: ".14em", color: C.bosque, margin: "4px 0 0", textTransform: "uppercase" }}>Comparte tus fotos</h1>
        <Divisor/>
        <div style={{ fontSize: 19, fontWeight: 500 }}>Sube las fotos que saques hoy y mira las de todos.</div>
      </div>
      <input ref={input} id="subir-fotos" type="file" accept="image/*" multiple style={{ display: "none" }} onChange={(e) => subir(e.target.files)}/>
      <button onClick={() => !prog && input.current?.click()} disabled={!!prog}
        style={{ display: "block", width: "100%", marginTop: 18, padding: "16px", background: prog ? C.salvia : C.salviaOsc, color: C.marfil, border: "none", borderRadius: 40, fontFamily: F.grabado, fontSize: 15, letterSpacing: ".14em", cursor: "pointer" }}>
        {prog ? "SUBIENDO…" : "SUBIR FOTOS"}
      </button>
      {!prog && <div style={{ textAlign: "center", marginTop: 8, fontSize: 15, color: C.suave }}>Puedes elegir muchas fotos de una vez.</div>}
      {prog && (
        <div style={{ marginTop: 12 }}>
          <div style={{ height: 10, background: C.lino, borderRadius: 10, overflow: "hidden" }}>
            <div style={{ width: `${Math.round(prog.hechas / prog.total * 100)}%`, height: "100%", background: C.salviaOsc, transition: "width .3s" }}/>
          </div>
          <div style={{ textAlign: "center", marginTop: 8, fontSize: 17, color: C.salviaOsc }}>Subiendo {prog.hechas} de {prog.total}…</div>
          <div style={{ textAlign: "center", fontSize: 15, color: "#8a3b2e" }}>No cierres esta página ni bloquees el celular hasta que termine.</div>
        </div>
      )}
      {estado && <div style={{ textAlign: "center", marginTop: 10, fontSize: 17, color: C.salviaOsc }}>{estado}</div>}
      <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
        {fotos?.slice(0, mostrar).map((f) => (
          <button key={f.nombre} onClick={() => setGrande(f.url)} style={{ padding: 0, border: "none", background: C.lino, aspectRatio: "1", borderRadius: 6, overflow: "hidden", cursor: "pointer" }}>
            <img src={f.url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}/>
          </button>
        ))}
      </div>
      {fotos && fotos.length > mostrar && (
        <button onClick={() => setMostrar((n) => n + 60)} style={{ display: "block", margin: "14px auto 0", background: "transparent", border: `1px solid ${C.salviaOsc}`, color: C.salviaOsc, borderRadius: 30, padding: "10px 20px", fontFamily: F.palo, fontSize: 12, letterSpacing: ".12em", cursor: "pointer" }}>
          VER MÁS FOTOS ({fotos.length - mostrar})
        </button>
      )}
      {fotos && fotos.length === 0 && !estado && <div style={{ textAlign: "center", color: C.suave, fontSize: 17, marginTop: 6 }}>Todavía no hay fotos. ¡Sube la primera!</div>}
      {!fotos && <div style={{ textAlign: "center", color: C.suave, fontSize: 17 }}>Cargando fotos…</div>}
      {grande && (
        <div onClick={() => setGrande(null)} style={{ position: "fixed", inset: 0, background: "rgba(28,31,25,.92)", display: "grid", placeItems: "center", zIndex: 50, padding: 12 }}>
          <img src={grande} alt="" style={{ maxWidth: "100%", maxHeight: "86vh", borderRadius: 6 }}/>
          <a href={grande} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
            style={{ position: "absolute", bottom: 22, color: C.marfil, fontFamily: F.palo, fontSize: 12, letterSpacing: ".14em", textDecoration: "none", border: `1px solid ${C.marfil}88`, borderRadius: 30, padding: "9px 18px" }}>ABRIR / GUARDAR</a>
        </div>
      )}
      <Regalo/>
    </Hoja>
  );
}
