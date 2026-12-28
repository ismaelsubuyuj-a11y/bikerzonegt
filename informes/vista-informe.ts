// Vista previa de un informe por enlace. Sin cuenta: la autorización es el código del enlace y, si lo tiene, el PIN.
// La base valida todo en informe_vista(); aquí solo se revisa la forma y se firman las fotos por una hora.
import { createClient } from "jsr:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ORIGEN = "https://conectategt.online";
const CAB = { "Access-Control-Allow-Origin": ORIGEN, "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Cache-Control": "no-store" };
const da = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CAB, "Content-Type": "application/json" } });
const FOTO = /^nube:([a-f0-9]{64}\.(?:jpg|png|webp))$/;
const FIRMA = /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CAB });
  if (req.method !== "POST") return da({ e: "no" }, 405);
  try {
    const crudo = await req.text();
    if (crudo.length > 210000) return da({ e: "no" }, 413);
    let b; try { b = JSON.parse(crudo); } catch { return da({ e: "no" }, 400); }
    const token = String(b?.token ?? ""), pin = String(b?.pin ?? "").slice(0, 12), accion = String(b?.accion ?? "");
    if (!/^[A-Za-z0-9_-]{32}$/.test(token) || !["abrir", "traer", "mirar", "comentar", "firmar"].includes(accion)) return da({ e: "no" }, 400);
    if (accion !== "firmar" && crudo.length > 10000) return da({ e: "no" }, 413);
    let obs = null;
    if (accion === "comentar" || accion === "firmar") {
      const o = b.obs ?? {}, limpio = (v: unknown) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim(), firma = accion === "firmar";
      obs = { tipo: o.tipo === "visto" ? "visto" : "observacion", seccion: /^[a-z]{1,30}$/.test(o.seccion ?? "") ? o.seccion : "general", autor: limpio(o.autor), cargo: limpio(o.cargo), texto: firma ? "" : limpio(o.texto), mod: Number.isSafeInteger(o.mod) ? o.mod : 0, huella: /^[0-9a-f]{64}$/.test(o.huella ?? "") ? o.huella : "", img: firma ? String(o.img ?? "") : null };
      if (obs.autor.length < 2 || obs.autor.length > 120 || obs.cargo.length > 120 || obs.texto.length > 1500 || (!firma && obs.tipo === "observacion" && !obs.texto)) return da({ e: "datos" }, 400);
      if (firma && (obs.img!.length >= 200000 || !FIRMA.test(obs.img!))) return da({ e: "datos" }, 400);
    }
    const { data, error } = await sb.rpc("informe_vista", { p_token: token, p_pin: pin, p_accion: accion, p_mod: Number.isSafeInteger(b.mod) ? b.mod : null, p_obs: obs });
    if (error) throw error;
    if (data.e) return da(data);
    if (data.datos) {
      const d = data.datos, usos: [Record<string, string>, string][] = [];
      const ver = (o: Record<string, string> | null | undefined) => { if (!o) return; const m = FOTO.exec(String(o.src ?? "")); if (m) usos.push([o, m[1]]); else o.src = ""; };
      (Array.isArray(d.fotos) ? d.fotos : []).forEach(ver);
      (Array.isArray(d.mapas) ? d.mapas : []).forEach((m: { fondo?: Record<string, string> }) => ver(m?.fondo));
      const nombres = [...new Set(usos.map((u) => u[1]))];
      if (nombres.length) {
        const { data: f, error: x } = await sb.storage.from("informes").createSignedUrls(nombres.map((n) => `${data.carpeta}/${n}`), 3600);
        if (x) throw x;
        const url = new Map(f.map((q, i) => [nombres[i], q.signedUrl ?? ""]));
        usos.forEach(([o, n]) => { o.src = url.get(n) ?? ""; });
      }
      delete data.carpeta;
    }
    return da(data);
  } catch (e) {
    console.error("vista-informe", (e as Error)?.message ?? e);
    return da({ e: "error" }, 500);
  }
});
