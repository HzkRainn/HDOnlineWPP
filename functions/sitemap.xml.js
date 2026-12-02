export async function onRequestGet({env}) {
 const site=String(env.SITE_URL||"https://example.invalid").replace(/\/$/,"");
 const rows=await env.DB.prepare("SELECT slug,updated_at,published_at FROM wallpapers WHERE status='published' ORDER BY published_at DESC LIMIT 50000").all();
 const urls=[`${site}/`,`${site}/about.html`,`${site}/contact.html`,`${site}/privacy.html`,`${site}/terms.html`,...(rows.results||[]).map(w=>`${site}/wallpaper/${encodeURIComponent(w.slug)}`)];
 const xml=`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u=>`<url><loc>${u.replace(/&/g,"&amp;")}</loc></url>`).join("")}</urlset>`;
 return new Response(xml,{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=900"}});
}
