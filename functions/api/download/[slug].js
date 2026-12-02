import { json } from "../../_shared.js";
export async function onRequestPost({params,env}) {
 const row=await env.DB.prepare("SELECT object_key FROM wallpapers WHERE slug=? AND status='published'").bind(params.slug).first();
 if(!row)return json({error:"Not found"},404);
 await env.DB.prepare("UPDATE wallpapers SET downloads=downloads+1 WHERE slug=?").bind(params.slug).run();
 return json({ok:true});
}
