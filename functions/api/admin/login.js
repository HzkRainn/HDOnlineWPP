import { json, makeSession, sessionCookie, hashText } from "../../_shared.js";
export async function onRequestPost({request,env}) {
  if(!env.ADMIN_PASSWORD || !env.SESSION_SECRET || env.SESSION_SECRET.length<32) return json({error:"Admin secrets belum dikonfigurasi."},503);
  const form=await request.json().catch(()=>null); if(!form || typeof form.password!=="string") return json({error:"Password wajib diisi."},400);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown", ipHash=await hashText(ip+env.SESSION_SECRET), now=Math.floor(Date.now()/1000);
  await env.DB.prepare("DELETE FROM login_attempts WHERE attempted_at < ?").bind(now-3600).run();
  const recent=await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash=? AND attempted_at > ?").bind(ipHash,now-900).first();
  if((recent?.n||0)>=8) return json({error:"Terlalu banyak percobaan. Coba lagi dalam 15 menit."},429);
  if(form.password!==env.ADMIN_PASSWORD){await env.DB.prepare("INSERT INTO login_attempts(ip_hash,attempted_at) VALUES(?,?)").bind(ipHash,now).run();return json({error:"Password tidak sesuai."},401);}
  await env.DB.prepare("DELETE FROM login_attempts WHERE ip_hash=?").bind(ipHash).run();
  const token=await makeSession(env.SESSION_SECRET);
  return new Response(JSON.stringify({ok:true}),{status:200,headers:{"content-type":"application/json","cache-control":"no-store","set-cookie":sessionCookie(token,request)}});
}
