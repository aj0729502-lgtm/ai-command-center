export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"method_not_allowed"});}
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY,auth=req.headers.authorization||"";
  if(!url||!key)return res.status(503).json({error:"backend_not_configured",message:"Report storage is not configured."});
  if(!auth.startsWith("Bearer "))return res.status(401).json({error:"unauthorized",message:"Sign in before submitting a report."});
  try{
    const check=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:auth}});
    if(!check.ok)return res.status(401).json({error:"invalid_session",message:"Please sign in again."});
    const user=await check.json(),body=req.body||{},description=typeof body.description==="string"?body.description.trim():"";
    if(description.length<12||description.length>4000)return res.status(400).json({error:"invalid_description",message:"Describe the issue in 12 to 4000 characters."});
    const saved=await fetch(url+"/rest/v1/issue_reports?select=id,status,created_at",{method:"POST",headers:{apikey:key,Authorization:auth,"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify({owner_id:user.id,description,page:typeof body.page==="string"?body.page.slice(0,500):"",user_agent:typeof body.userAgent==="string"?body.userAgent.slice(0,300):""})});
    const data=await saved.json().catch(()=>({}));
    if(!saved.ok)return res.status(502).json({error:"save_failed",message:data.message||data.hint||"Could not save report."});
    return res.status(201).json({ok:true,report:data[0],message:"Report saved securely."});
  }catch{return res.status(502).json({error:"service_unavailable",message:"Report service unavailable."});}
}