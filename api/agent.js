const crypto=require("node:crypto");
module.exports=async function(req,res){
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const key=process.env.GEMINI_API_KEY;
 const supabaseUrl=process.env.SUPABASE_URL;
 const anonKey=process.env.SUPABASE_ANON_KEY;
 if(!key||!supabaseUrl||!anonKey)return res.status(503).json({error:"AI service is not ready. Please try again later."});
 const auth=String(req.headers.authorization||"");
 const match=auth.match(/^Bearer\s+(.+)$/i);
 if(!match)return res.status(401).json({error:"Please sign in to use the AI assistant."});
 try{
  const verify=await fetch(supabaseUrl.replace(/\/$/,"")+"/auth/v1/user",{headers:{apikey:anonKey,Authorization:"Bearer "+match[1]},signal:AbortSignal.timeout(10000)});
  if(!verify.ok)return res.status(401).json({error:"Your session has expired. Please sign in again."});
  const user=await verify.json();if(!user?.id)return res.status(401).json({error:"Please sign in to continue."});
  const prompt=String(req.body?.prompt||"").trim();
  const webResearch=req.body?.webResearch===true;
  if(!prompt||prompt.length>8000)return res.status(400).json({error:"Please enter a task (maximum 8,000 characters)."});
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({systemInstruction:{parts:[{text:"You are AI Command Center, a professional marketing operations copilot. Create practical campaign strategies, platform-specific social content, SEO drafts, scripts, calendars and workflow plans. Never claim you published, connected, scheduled or accessed analytics unless verified. Prepare drafts only; never ask users to paste passwords or API secrets. Do not invent brand facts, customer data or metrics. Be clear, concise and actionable."}]},contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{temperature:.65,maxOutputTokens:1800},...(webResearch?{tools:[{google_search:{}}]}:{})}),signal:AbortSignal.timeout(45000)});
  const data=await r.json();if(!r.ok)return res.status(502).json({error:data?.error?.message||"AI provider request failed."});
  const output=(data.candidates||[]).flatMap(c=>c.content?.parts||[]).map(p=>p.text||"").join("\n");
  if(!output)return res.status(502).json({error:"The AI returned an empty response. Please retry."});
  const grounding=(data.candidates||[]).flatMap(c=>c.groundingMetadata?.groundingChunks||[]).map(x=>x.web).filter(x=>x?.uri).map(x=>({title:x.title||x.uri,url:x.uri}));
  return res.status(200).json({text:output,model:"gemini-2.5-flash",sources:grounding});
 }catch(e){return res.status(502).json({error:"AI service is temporarily unavailable. Please retry shortly."});}
};