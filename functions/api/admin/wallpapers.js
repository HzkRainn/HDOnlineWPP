import { json, requireAdmin, safeText, slugify, verifyImage } from "../../_shared.js";
const categories=["nature","fantasy","space","cyberpunk","abstract","architecture"];
const orientations=["desktop","mobile","ultrawide","square"];
export async function onRequestGet({request,env}) {
 const denied=await requireAdmin(request,env); if(denied)return denied;
 const rows=await env.DB.prepare("SELECT * FROM wallpapers ORDER BY created_at DESC LIMIT 500").all();
 return json({items:(rows.results||[]).map(x=>({...x,image_url:`${String(env.PUBLIC_ASSETS_BASE_URL||"").replace(/\/$/,"")}/${x.object_key}`}))});
}
export async function onRequestPost({request,env}) {
 const denied=await requireAdmin(request,env); if(denied)return denied;
 const form=await request.formData(), file=form.get("file");
 const max=(Number(env.MAX_UPLOAD_MB)||15)*1024*1024, checked=await verifyImage(file,max); if(!checked.ok)return json({error:checked.error},400);
 const titleId=safeText(form.get("title_id"),140), titleEn=safeText(form.get("title_en"),140), descId=safeText(form.get("description_id"),600), descEn=safeText(form.get("description_en"),600);
 const category=safeText(form.get("category"),30), orientation=safeText(form.get("orientation"),20), resolution=safeText(form.get("resolution"),30), width=Number(form.get("width")), height=Number(form.get("height"));
 if(!titleId||!titleEn||!descId||!descEn||!categories.includes(category)||!orientations.includes(orientation)||!resolution||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>30000||height>30000)return json({error:"Lengkapi judul, deskripsi, kategori, orientasi, resolusi, dan dimensi gambar dengan benar."},400);
 const generator=safeText(form.get("generator"),120), prompt=safeText(form.get("prompt"),4000), license=safeText(form.get("license"),500), status=form.get("status")==="published"?"published":"draft";
 if(!generator||!license)return json({error:"Nama generator AI dan keterangan lisensi wajib diisi."},400);
 const base=slugify(form.get("slug")||titleEn)||crypto.randomUUID(), slug=base+"-"+crypto.randomUUID().slice(0,6), id=crypto.randomUUID(), key=`wallpapers/${new Date().getUTCFullYear()}/${id}.${checked.ext}`;
 await env.WALLPAPERS.put(key,file.stream(),{httpMetadata:{contentType:checked.type,cacheControl:"public, max-age=31536000, immutable"},customMetadata:{slug,title:titleEn}});
 try {
  await env.DB.prepare(`INSERT INTO wallpapers(id,slug,title_id,title_en,description_id,description_en,category,orientation,resolution,width,height,format,file_size,object_key,generator,prompt,license,status,published_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,CASE WHEN ?='published' THEN datetime('now') ELSE NULL END)`)
  .bind(id,slug,titleId,titleEn,descId,descEn,category,orientation,resolution,width,height,checked.ext,file.size,key,generator,prompt,license,status,status).run();
 } catch(e) { await env.WALLPAPERS.delete(key); throw e; }
 return json({ok:true,id,slug},201);
}
