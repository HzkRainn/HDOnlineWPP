import { json, clearSessionCookie } from "../../_shared.js";
export async function onRequestPost({request}) { return new Response(JSON.stringify({ok:true}),{status:200,headers:{"content-type":"application/json","cache-control":"no-store","set-cookie":clearSessionCookie(request)}}); }
