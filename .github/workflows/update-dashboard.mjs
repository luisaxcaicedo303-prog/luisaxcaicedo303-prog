const username = "luisaxcaicedo303-prog";
const token = process.env.GITHUB_TOKEN;
const headers = { "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(token ? { Authorization: "Bearer " + token } : {}) };
const api = async (url) => {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error("GitHub API " + response.status + " for " + url);
  return response.json();
};
const esc = (value) => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&apos;");
const shell = (title, body, width=320, height=190) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title"><title id="title">${esc(title)}</title><defs><linearGradient id="accent" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#A78BFA"/><stop offset="1" stop-color="#60A5FA"/></linearGradient><linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0B0824"/><stop offset="1" stop-color="#171245"/></linearGradient><radialGradient id="neb" cx=".9" cy=".1" r=".6"><stop stop-color="#7C3AED" stop-opacity=".3"/><stop offset="1" stop-color="#7C3AED" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" rx="15" fill="url(#fondo)"/><rect width="100%" height="100%" rx="15" fill="url(#neb)"/><rect x="1" y="1" width="${width-2}" height="${height-2}" rx="14" fill="none" stroke="url(#accent)" stroke-opacity=".8"/><circle cx="20" cy="21" r="5" fill="#FCD58A"/><circle cx="20" cy="21" r="8" fill="#FCD58A" opacity=".2"/><circle cx="38" cy="21" r="5" fill="#E2DCFB"/><circle cx="40.5" cy="18.5" r="4.3" fill="#0E0A2C"/><text x="54" y="25" fill="#A9A6D6" font-family="monospace" font-size="10" letter-spacing="1">${esc(title)}</text><circle cx="${width-22}" cy="20" r="1.3" fill="#fff" opacity=".8"/><circle cx="${width-40}" cy="30" r="1" fill="#fff" opacity=".6"/><path d="M16 39H${width-16}" stroke="#2E2866"/>${body}</svg>`;
const txt = (x,y,value,size=12,color="#EEF0FF",anchor="start",weight="400") => `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-family="monospace" font-size="${size}" font-weight="${weight}">${esc(value)}</text>`;
const profile = await api("https://api.github.com/users/" + username);
const repos = await api("https://api.github.com/users/" + username + "/repos?per_page=100&sort=updated");
const stars = repos.reduce((sum,repo)=>sum+repo.stargazers_count,0);
const forks = repos.reduce((sum,repo)=>sum+repo.forks_count,0);
const overview = [
  txt(18,70,"REPOSITORIOS PÚBLICOS",10,"#A9A6D6"),
  txt(18,119,String(profile.public_repos).padStart(2,"0"),39,"#A78BFA","start","700"),
  txt(18,143,"repositorios",10,"#8C89BE"),
  txt(170,70,"ESTRELLAS",10,"#A9A6D6"),
  txt(170,119,String(stars).padStart(2,"0"),39,"#60A5FA","start","700"),
  txt(170,143,"en repos públicos",10,"#8C89BE"),
  txt(18,171,"SEGUIDORES  " + profile.followers,10,"#7DD3FC"),
  txt(170,171,"BIFURCACIONES  " + forks,10,"#7DD3FC")
].join("");
await Bun.write("stats-overview.svg", shell("RESUMEN DEL PERFIL", overview));
const since = Date.now() - 84*24*60*60*1000;
const events = await api("https://api.github.com/users/" + username + "/events/public?per_page=100");
const weeks = Array(12).fill(0);
for (const event of events) {
  if (event.type !== "PushEvent") continue;
  const timestamp = new Date(event.created_at).getTime();
  if (timestamp < since) continue;
  const index = Math.min(11, Math.floor((timestamp-since)/(7*24*60*60*1000)));
  weeks[index] += event.payload?.commits?.length || 1;
}
const max = Math.max(1,...weeks);
let bars = "";
weeks.forEach((value,index)=>{
  const h = Math.max(3, Math.round((value/max)*76));
  const x = 19 + index*24;
  bars += `<rect x="${x}" y="${145-h}" width="15" height="${h}" rx="3" fill="${value ? "url(#accent)" : "#2E2866"}"/>`;
});
const total = weeks.reduce((a,b)=>a+b,0);
const activity = txt(18,62,"ACTIVIDAD · ÚLTIMAS 12 SEMANAS",10,"#A9A6D6")+bars+txt(18,171,total+" commits en las últimas semanas",10,"#7DD3FC");
await Bun.write("stats-activity.svg", shell("ACTIVIDAD DE CONTRIBUCIONES", activity));
const languageTotals = {};
for (const repo of repos.filter(r=>!r.fork).slice(0,50)) {
  const languages = await api("https://api.github.com/repos/"+username+"/"+repo.name+"/languages");
  for (const [name,bytes] of Object.entries(languages)) languageTotals[name]=(languageTotals[name]||0)+bytes;
}
const sorted = Object.entries(languageTotals).sort((a,b)=>b[1]-a[1]).slice(0,5);
const sum = sorted.reduce((a,[,v])=>a+v,0)||1;
const colors = ["#A78BFA","#60A5FA","#7DD3FC","#F0ABFC","#818CF8"];
let offset = 0;
let segments = "";
sorted.forEach(([name,value],i)=>{
  const pct=value/sum*100;
  segments += `<circle cx="82" cy="112" r="43" fill="none" stroke="${colors[i]}" stroke-width="13" pathLength="100" stroke-dasharray="${pct} ${100-pct}" stroke-dashoffset="${-offset}" transform="rotate(-90 82 112)"/>`;
  offset += pct;
});
let labels = "";
sorted.forEach(([name,value],i)=>{
  const y=75+i*21;
  labels += `<circle cx="158" cy="${y-4}" r="4" fill="${colors[i]}"/>`+txt(170,y,name,10,"#EEF0FF")+txt(300,y,Math.round(value/sum*100)+"%",10,"#8C89BE","end");
});
const language = segments+txt(82,116,sorted.length ? "CÓDIGO" : "N/A",11,"#EEF0FF","middle","700")+labels;
await Bun.write("stats-languages.svg", shell("LENGUAJES MÁS USADOS", language));

// =====================================================
//  ACTIVIDAD SOL Y LUNA: la luna se come las estrellas
//  (tus contribuciones) y el sol las vuelve a encender
// =====================================================
async function leerCalendario() {
  // 1) API oficial de GitHub (funciona dentro de GitHub Actions)
  try {
    const r = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}}",
        variables: { login: username },
      }),
    });
    const data = await r.json();
    const cal = data?.data?.user?.contributionsCollection?.contributionCalendar;
    if (cal) {
      const niveles = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
      return {
        total: cal.totalContributions,
        semanas: cal.weeks.map((w) => w.contributionDays.map((d) => ({ fecha: d.date, dia: d.weekday, nivel: niveles[d.contributionLevel] ?? 0 }))),
      };
    }
  } catch (e) { console.log("GraphQL no disponible:", e.message); }
  // 2) respaldo: la página pública de contribuciones
  const html = await (await fetch("https://github.com/users/" + username + "/contributions")).text();
  const dias = [...html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)].map(([td]) => ({
    fecha: (td.match(/data-date="([^"]+)"/) || [])[1],
    nivel: Number((td.match(/data-level="(\d)"/) || [])[1] || 0),
  })).filter((d) => d.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const semanas = [];
  for (const d of dias) {
    d.dia = new Date(d.fecha + "T12:00:00Z").getUTCDay();
    if (!semanas.length || d.dia === 0) semanas.push([]);
    semanas[semanas.length - 1].push(d);
  }
  return { total: null, semanas };
}

function dibujarSolYLuna({ total, semanas }) {
  const W = 960, H = 250, celda = 16;
  const ancho = semanas.length * celda;
  const x0 = Math.round((W - ancho) / 2), y0 = 78;
  const D = 18;                  // segundos de una vuelta
  const viaje = 0.82;            // parte del tiempo que tarda la luna en cruzar
  const retraso = 0.1;           // el sol va detrás de la luna
  const desde = x0 - 40, hasta = x0 + ancho + 40;
  const f = (n) => n.toFixed(4);
  const colores = ["#2E2866", "#818CF8", "#A78BFA", "#60A5FA", "#E0E7FF"];
  const meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  let estrellas = "", etiquetas = "", mesAnterior = -1, ultimaX = -99;
  semanas.forEach((semana, i) => {
    const x = x0 + i * celda + celda / 2;
    const primero = semana[0];
    if (primero) {
      const m = Number(primero.fecha.slice(5, 7)) - 1;
      if (m !== mesAnterior) {
        if (x - ultimaX > 34 && i < semanas.length - 2) { etiquetas += txt(x - 6, y0 - 12, meses[m], 10, "#8C89BE"); ultimaX = x; }
        mesAnterior = m;
      }
    }
    const tm = viaje * (x - desde) / (hasta - desde);
    const ts = Math.min(0.985, tm + retraso);
    for (const d of semana) {
      const y = y0 + d.dia * celda + celda / 2;
      if (!d.nivel) { estrellas += `<circle cx="${x}" cy="${y}" r="1.4" fill="${colores[0]}"/>`; continue; }
      const s = 2.6 + d.nivel * 1.25;
      const anim = `<animate attributeName="opacity" values="1;1;0;0;1;1" keyTimes="0;${f(tm)};${f(tm + 0.006)};${f(ts)};${f(ts + 0.012)};1" dur="${D}s" repeatCount="indefinite"/>`;
      estrellas += `<path d="M${x} ${y - s}L${x + s * 0.32} ${y - s * 0.32}L${x + s} ${y}L${x + s * 0.32} ${y + s * 0.32}L${x} ${y + s}L${x - s * 0.32} ${y + s * 0.32}L${x - s} ${y}L${x - s * 0.32} ${y - s * 0.32}Z" fill="${colores[d.nivel]}"${d.nivel === 4 ? ' filter="url(#brilla)"' : ""}>${anim}</path>`;
    }
  });
  ["lun", "mié", "vie"].forEach((n, k) => (etiquetas += txt(x0 - 30, y0 + (1 + k * 2) * celda + 12, n, 9, "#8C89BE")));

  const yc = y0 + 3 * celda + celda / 2;
  const ruta = `M${desde} ${yc} C ${desde + 200} ${yc - 40}, ${hasta - 400} ${yc + 40}, ${(desde + hasta) / 2} ${yc} S ${hasta - 120} ${yc - 36}, ${hasta} ${yc}`;
  const luna = `<g><animateMotion path="${ruta}" dur="${D}s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;${viaje};1" calcMode="linear"/>
    <circle r="17" fill="#C4B5FD" opacity=".18"/>
    <circle r="11" fill="url(#luna)" filter="url(#brilla)"/>
    <circle cx="5" cy="-4" r="9" fill="#0E0A2C"><animate attributeName="cx" values="11;5;11" dur="0.45s" repeatCount="indefinite"/></circle>
    <circle cx="-4" cy="2" r="1.6" fill="#8B7FC7" opacity=".6"/></g>`;
  const sol = `<g><animateMotion path="${ruta}" dur="${D}s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;${retraso};${f(viaje + retraso)};1" calcMode="linear"/>
    <circle r="20" fill="#FCD58A" opacity=".16"/>
    <g stroke="#FCD58A" stroke-width="2" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="6s" repeatCount="indefinite"/>
      <line y1="-14" y2="-19"/><line y1="14" y2="19"/><line x1="-14" x2="-19"/><line x1="14" x2="19"/><line x1="10" y1="10" x2="13" y2="13"/><line x1="-10" y1="-10" x2="-13" y2="-13"/><line x1="10" y1="-10" x2="13" y2="-13"/><line x1="-10" y1="10" x2="-13" y2="13"/></g>
    <circle r="10" fill="url(#sol)" filter="url(#brilla)"/></g>`;

  const pie = total === null ? "Actividad del último año" : `${total} contribuciones en el último año`;
  const cuerpo = `<defs><radialGradient id="luna" cx=".35" cy=".32"><stop stop-color="#FFFFFF"/><stop offset=".6" stop-color="#E2DCFB"/><stop offset="1" stop-color="#8B7FC7"/></radialGradient><radialGradient id="sol" cx=".38" cy=".35"><stop stop-color="#FFF7D6"/><stop offset=".5" stop-color="#FCD58A"/><stop offset="1" stop-color="#F59E0B"/></radialGradient><filter id="brilla" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    + etiquetas + estrellas + luna + sol
    + txt(x0, H - 22, pie, 11, "#7DD3FC")
    + txt(x0 + ancho, H - 22, "la luna se come las estrellas · el sol las enciende", 10, "#8C89BE", "end");
  return shell("ACTIVIDAD DE CONTRIBUCIONES · SOL Y LUNA", cuerpo, W, H);
}

try {
  const calendario = await leerCalendario();
  if (calendario.semanas.length) await Bun.write("actividad-sol-luna.svg", dibujarSolYLuna(calendario));
  else console.log("No se encontró el calendario de contribuciones");
} catch (e) {
  console.log("No se pudo dibujar la actividad:", e.message);
}
