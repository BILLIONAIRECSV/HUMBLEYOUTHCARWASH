export const TZ="America/Aruba";
export const toMin=t=>{const[h,m]=t.split(":");return +h*60+ +m};
export const fmt=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
export const nowIn=()=>{const s=new Date().toLocaleString("sv-SE",{timeZone:TZ});return{date:s.slice(0,10),min:toMin(s.slice(11,16))}};
export const addDays=(d,n)=>new Date(Date.parse(d+"T12:00:00Z")+n*864e5).toISOString().slice(0,10);
export const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&addDays(d,0)===d;
export const blocked=(bl,date,a,b)=>(bl||[]).some(x=>x.date===date&&(!x.from||(a<toMin(x.to||"23:59")&&b>toMin(x.from))));
export function occupied(bookings){const s=new Set();for(const b of bookings){if(b.status!=="pending"&&b.status!=="confirmed")continue;const t=toMin(b.time);for(let i=0;i<b.units;i++)s.add(b.date+"T"+fmt(t+i*b.step))}return s}
export function slots(cfg,date,dur,occ,now=nowIn()){
 const h=cfg.hours?.[new Date(date+"T12:00:00Z").getUTCDay()];if(!h||!h.open||!h.close||!(dur>0))return[];
 const step=cfg.step||30,n=Math.ceil(dur/step),o=toMin(h.open),c=toMin(h.close),out=[];
 for(let t=o;t+dur<=c;t+=step){
  if(date<now.date||(date===now.date&&t<now.min+(cfg.leadMinutes||0)))continue;
  if(blocked(cfg.blocks,date,t,t+n*step))continue;
  let free=true;for(let i=0;i<n;i++)if(occ.has(date+"T"+fmt(t+i*step))){free=false;break}
  if(free)out.push(fmt(t))}
 return out}
