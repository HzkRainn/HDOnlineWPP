const COOKIE_NAME = "hdwpp_admin";
const enc = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0));

export function json(data, status=200, headers={}) {
  return new Response(JSON.stringify(data), { status, headers: {"content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...headers} });
}
export function slugify(value) {
  return String(value||"").normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,90);
}
export function safeText(value, max=5000) { return String(value ?? "").trim().slice(0,max); }
export function publicAssetUrl(env, key) { return `${String(env.PUBLIC_ASSETS_BASE_URL||"").replace(/\/$/,"")}/${key.split("/").map(encodeURIComponent).join("/")}`; }
async function hmac(secret, message) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), {name:"HMAC",hash:"SHA-256"}, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}
export async function makeSession(secret) {
  const payload = b64url(enc.encode(JSON.stringify({role:"admin", exp:Date.now()+8*60*60*1000, nonce:crypto.randomUUID()})));
  return `${payload}.${b64url(await hmac(secret,payload))}`;
}
export async function validSession(request, secret) {
  const cookie = request.headers.get("Cookie")||"";
  const token = cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE_NAME+"="))?.slice(COOKIE_NAME.length+1);
  if(!token || !secret) return false;
  const [payload, signature] = token.split("."); if(!payload||!signature) return false;
  const expected = b64url(await hmac(secret,payload));
  if(signature.length!==expected.length) return false;
  let diff=0; for(let i=0;i<signature.length;i++) diff |= signature.charCodeAt(i)^expected.charCodeAt(i);
  if(diff!==0) return false;
  try { const data=JSON.parse(new TextDecoder().decode(fromB64url(payload))); return data.role==="admin" && data.exp>Date.now(); } catch { return false; }
}
export function sessionCookie(token, request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=28800${secure}`;
}
export function clearSessionCookie(request) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${secure}`;
}
export async function requireAdmin(request, env) {
  if(!await validSession(request,env.SESSION_SECRET)) return json({error:"Unauthorized"},401);
  return null;
}
export async function hashText(value) {
  return b64url(await crypto.subtle.digest("SHA-256",enc.encode(value)));
}
export async function verifyImage(file, maxBytes) {
  if(!file || file.size<16 || file.size>maxBytes) return {ok:false,error:`File harus berukuran 16 byte sampai ${Math.round(maxBytes/1024/1024)} MB.`};
  const head=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const starts=(arr)=>arr.every((v,i)=>head[i]===v);
  let type="",ext="";
  if(starts([0xFF,0xD8,0xFF])) {type="image/jpeg";ext="jpg";}
  else if(starts([0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A])) {type="image/png";ext="png";}
  else if(String.fromCharCode(...head.slice(0,4))==="RIFF" && String.fromCharCode(...head.slice(8,12))==="WEBP") {type="image/webp";ext="webp";}
  else if(String.fromCharCode(...head.slice(4,12)).includes("ftypavif") || String.fromCharCode(...head.slice(4,12)).includes("ftypavis")) {type="image/avif";ext="avif";}
  else return {ok:false,error:"Format tidak dikenali. Gunakan JPEG, PNG, WebP, atau AVIF."};
  return {ok:true,type,ext};
}
export function corsSafeHeaders(){return {"x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin"};}
