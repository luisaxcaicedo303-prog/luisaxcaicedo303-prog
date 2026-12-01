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
