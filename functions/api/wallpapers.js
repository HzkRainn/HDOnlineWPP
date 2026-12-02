import { json, publicAssetUrl } from "../_shared.js";
export async function onRequestGet({request,env}) {
  const url=new URL(request.url), q=(url.searchParams.get("q")||"").trim().slice(0,100), category=url.searchParams.get("category"), orientation=url.searchParams.get("orientation"), resolution=url.searchParams.get("resolution"), page=Math.max(1,Math.min(100,Number(url.searchParams.get("page")||1))), limit=Math.max(1,Math.min(48,Number(url.searchParams.get("limit")||24)));
  const where=["status='published'"], binds=[];
  if(category && ["nature","fantasy","space","cyberpunk","abstract","architecture"].includes(category)){where.push("category=?");binds.push(category);}
  if(orientation && ["desktop","mobile","ultrawide","square"].includes(orientation)){where.push("orientation=?");binds.push(orientation);}
  if(resolution){where.push("resolution=?");binds.push(resolution.slice(0,30));}
  if(q){where.push("(title_id LIKE ? OR title_en LIKE ? OR description_id LIKE ? OR description_en LIKE ? OR category LIKE ?)");const term=`%${q}%`;binds.push(term,term,term,term,term);}
  const clause=where.join(" AND ");
  const rows=await env.DB.prepare(`SELECT id,slug,title_id,title_en,description_id,description_en,category,orientation,resolution,width,height,format,file_size,object_key,generator,license,downloads,published_at FROM wallpapers WHERE ${clause} ORDER BY published_at DESC LIMIT ? OFFSET ?`).bind(...binds,limit,(page-1)*limit).all();
  const total=await env.DB.prepare(`SELECT COUNT(*) AS total FROM wallpapers WHERE ${clause}`).bind(...binds).first();
  return json({items:(rows.results||[]).map(x=>({...x,image_url:publicAssetUrl(env,x.object_key)})),total:total?.total||0,page,limit});
}
