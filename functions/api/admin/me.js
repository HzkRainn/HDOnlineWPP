import { json, requireAdmin } from "../../_shared.js";
export async function onRequestGet({request,env}) { const denied=await requireAdmin(request,env); return denied||json({ok:true,role:"admin"}); }
