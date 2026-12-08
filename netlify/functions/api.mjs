import{getStore}from"@netlify/blobs";import c from"node:crypto";
import{slots,occupied,fmt,toMin,nowIn,addDays,validDate}from"../../lib/slots.mjs";
const E=process.env,st=()=>getStore("hycw");
const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"content-type":"application/json","cache-control":"no-store"}});
const DEF={services:[],hours:{},step:30,leadMinutes:60,maxDaysAhead:60,blocks:[],business:{name:"Humble Youth Car Wash",phone:"",email:""}};
const getCfg=async()=>({...DEF,...((await st().get("config",{type:"json"}))||{})});
const allB=async()=>{const{blobs}=await st().list({prefix:"b:"});return(await Promise.all(blobs.map(b=>st().get(b.key,{type:"json"})))).filter(Boolean)};
const sg=p=>c.createHmac("sha256",E.SESSION_SECRET||"x").update(p).digest("hex");
const ok=r=>{const[p,s]=(r.headers.get("authorization")||"").replace("Bearer ","").split(".");return !!(E.SESSION_SECRET&&s&&+p>Date.now()&&s.length===64&&c.timingSafeEqual(Buffer.from(s),Buffer.from(sg(p))))};
const mail=async(subject,html)=>{if(!E.RESEND_API_KEY||!E.NOTIFY_EMAIL)return;try{await fetch("https://api.resend.com/emails",{method:"POST",headers:{authorization:"Bearer "+E.RESEND_API_KEY,"content-type":"application/json"},body:JSON.stringify({from:E.FROM_EMAIL||"onboarding@resend.dev",to:[E.NOTIFY_EMAIL],subject,html})})}catch{}};
const release=async b=>{for(let i=0;i<b.units;i++)await st().delete(`u:${b.date}T${fmt(toMin(b.time)+i*b.step)}`)};
const esc=s=>String(s).replace(/[&<>]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[x]));
export const config={path:"/api/*"};
export default async req=>{
const u=new URL(req.url),p=u.pathname.replace(/^\/api\//,""),m=req.method;
try{
if(p==="config"){const g=await getCfg();return J({business:g.business,maxDaysAhead:g.maxDaysAhead,today:nowIn().date,services:g.services.map(({id,name,price,truckPrice,duration})=>({id,name,price,truckPrice,duration}))})}
if(p==="slots"){const g=await getCfg(),s=g.services.find(x=>x.id===u.searchParams.get("service")),d=u.searchParams.get("date");
 if(!s||!validDate(d)||d>addDays(nowIn().date,g.maxDaysAhead))return J({times:[]});
 return J({times:slots(g,d,s.duration,occupied(await allB()))})}
if(p==="book"&&m==="POST"){
 const b=await req.json(),g=await getCfg(),s=g.services.find(x=>x.id===b.service),truck=b.vehicle==="truck",price=truck?s?.truckPrice:s?.price;
 if(!s||!(price>0))return J({error:"That service or vehicle type is not available"},400);
 const name=String(b.name||"").trim(),phone=String(b.phone||"").trim(),email=String(b.email||"").trim();
 if(name.length<2||!/^\+?[\d\s()-]{7,20}$/.test(phone)||(email&&!/^\S+@\S+\.\S+$/.test(email)))return J({error:"Please enter a valid name and phone number"},400);
 const d=b.date;if(!validDate(d)||d>addDays(nowIn().date,g.maxDaysAhead))return J({error:"Invalid date"},400);
 if(!slots(g,d,s.duration,occupied(await allB())).includes(b.time))return J({error:"That time is no longer available. Please choose another."},409);
 const step=g.step,n=Math.ceil(s.duration/step),t0=toMin(b.time),ref="HYCW-"+c.randomBytes(3).toString("hex").toUpperCase(),keys=[];
 for(let i=0;i<n;i++){const k=`u:${d}T${fmt(t0+i*step)}`,r=await st().set(k,ref,{onlyIfNew:true});if(!r.modified){await Promise.all(keys.map(x=>st().delete(x)));return J({error:"That time was just taken. Please choose another."},409)}keys.push(k)}
 const bk={ref,status:"pending",service:s.id,serviceName:s.name,vehicle:truck?"truck":"car",price,duration:s.duration,date:d,time:b.time,step,units:n,name,phone,email,notes:String(b.notes||"").slice(0,300),created:new Date().toISOString()};
 try{await st().setJSON("b:"+ref,bk)}catch(e){await Promise.all(keys.map(x=>st().delete(x)));throw e}
 await mail("New booking "+ref,`<p>${esc(name)} ${esc(phone)}<br>${esc(s.name)} (${bk.vehicle}) ${d} ${b.time}<br>$${price}</p>`);
 return J({ref,date:d,time:b.time,price,serviceName:s.name,status:"pending"})}
if(p==="lookup"){const bk=await st().get("b:"+(u.searchParams.get("ref")||"").toUpperCase(),{type:"json"}),dg=x=>String(x).replace(/\D/g,"");
 return bk&&dg(bk.phone)===dg(u.searchParams.get("phone")||"x")?J({ref:bk.ref,status:bk.status,serviceName:bk.serviceName,date:bk.date,time:bk.time,price:bk.price}):J({error:"No booking matches those details"},404)}
if(p==="login"&&m==="POST"){const{password}=await req.json();if(E.ADMIN_PASSWORD&&E.SESSION_SECRET&&password===E.ADMIN_PASSWORD){const e=String(Date.now()+864e5);return J({token:e+"."+sg(e)})}return J({error:"Invalid login"},401)}
if(p.startsWith("admin/")){if(!ok(req))return J({error:"auth"},401);const a=p.slice(6);
 if(a==="data")return J({config:await getCfg(),bookings:await allB(),today:nowIn().date,email:!!(E.RESEND_API_KEY&&E.NOTIFY_EMAIL)});
 if(a==="config"&&m==="PUT"){const b=await req.json(),num=x=>x===null||x===""||x===undefined?null:+x;
  const services=(b.services||[]).map(s=>({id:s.id||c.randomUUID().slice(0,8),name:String(s.name||"").trim(),price:num(s.price),truckPrice:num(s.truckPrice),duration:Math.round(+s.duration)}));
  if(services.some(s=>!s.name||!(s.price>0)||!(s.duration>0)||(s.truckPrice!==null&&!(s.truckPrice>0))))return J({error:"Each service needs a name, a price above 0 and a duration. Truck price is optional."},400);
  const T=/^\d{2}:\d{2}$/,hours={};for(let d=0;d<7;d++){const h=b.hours?.[d];hours[d]=h&&T.test(h.open)&&T.test(h.close)&&h.open<h.close?{open:h.open,close:h.close}:null}
  const blocks=(b.blocks||[]).filter(x=>validDate(x.date)).map(x=>({id:x.id||c.randomUUID().slice(0,8),date:x.date,from:T.test(x.from||"")?x.from:"",to:T.test(x.to||"")?x.to:"",note:String(x.note||"").slice(0,100)}));
  const step=Math.min(120,Math.max(5,Math.round(+b.step)||30));
  await st().setJSON("config",{services,hours,blocks,step,leadMinutes:Math.max(0,+b.leadMinutes||0),maxDaysAhead:Math.min(365,Math.max(1,+b.maxDaysAhead||60)),business:{name:String(b.business?.name||"Humble Youth Car Wash"),phone:String(b.business?.phone||""),email:String(b.business?.email||"")}});return J({ok:1})}
 if(a==="booking"&&m==="PUT"){const{ref,status}=await req.json(),bk=await st().get("b:"+ref,{type:"json"});if(!bk)return J({error:"Not found"},404);
  const ok2={confirmed:["pending"],completed:["confirmed"],cancelled:["pending","confirmed"]}[status];if(!ok2||!ok2.includes(bk.status))return J({error:"That change is not allowed from "+bk.status},400);
  if(status==="cancelled")await release(bk);bk.status=status;bk[status+"At"]=new Date().toISOString();await st().setJSON("b:"+ref,bk);return J({ok:1})}}
return J({error:"Not found"},404)}catch(e){return J({error:"Server error"},500)}}
