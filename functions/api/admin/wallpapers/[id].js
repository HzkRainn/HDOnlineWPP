import { json, requireAdmin, safeText } from "../../../_shared.js";
export async function onRequestPatch({request,env,params}) {
 const denied=await requireAdmin(request,env); if(denied)return denied;
 const data=await request.json().catch(()=>null); if(!data)return json({error:"JSON tidak valid."},400);
 const allowed={title_id:140,title_en:140,description_id:600,description_en:600,category:30,orientation:20,resolution:30,generator:120,prompt:4000,license:500,status:20};
 const sets=[],values=[];
 for(const [key,max] of Object.entries(allowed)){if(data[key]!==undefined){sets.push(`${key}=?`);values.push(safeText(data[key],max));}}
 if(!sets.length)return json({error:"Tidak ada perubahan."},400);
 if(data.status!==undefined && !["draft","published"].includes(data.status))return json({error:"Status tidak valid."},400);
 if(data.category!==undefined && !["nature","fantasy","space","cyberpunk","abstract","architecture"].includes(data.category))return json({error:"Kategori tidak valid."},400);
 if(data.orientation!==undefined && !["desktop","mobile","ultrawide","square"].includes(data.orientation))return json({error:"Orientasi tidak valid."},400);
 if(data.status==="published")sets.push("published_at=COALESCE(published_at,datetime('now'))");
 if(data.status==="draft")sets.push("published_at=NULL");
 sets.push("updated_at=datetime('now')");
 values.push(params.id);
 const result=await env.DB.prepare(`UPDATE wallpapers SET ${sets.join(",")} WHERE id=?`).bind(...values).run();
 if(!result.meta.changes)return json({error:"Wallpaper tidak ditemukan."},404);
 return json({ok:true});
}
export async function onRequestDelete({request,env,params}) {
 const denied=await requireAdmin(request,env); if(denied)return denied;
 const row=await env.DB.prepare("SELECT object_key FROM wallpapers WHERE id=?").bind(params.id).first();
 if(!row)return json({error:"Wallpaper tidak ditemukan."},404);
 await env.DB.prepare("DELETE FROM wallpapers WHERE id=?").bind(params.id).run();
 await env.WALLPAPERS.delete(row.object_key);
 return json({ok:true});
}
