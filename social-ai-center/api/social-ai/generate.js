const MAX_PROMPT=8000;
function buildPrompt(body){
  if(typeof body.prompt==="string"&&body.prompt.trim())return body.prompt.trim().slice(0,MAX_PROMPT);
  const topic=typeof body.topic==="string"?body.topic.trim():"";
  if(!topic)return "";
  return ["You are a senior social media strategist and copywriter.","Create one high-quality "+(body.format||"social media post")+" about: "+topic,"Target audience: "+(body.audience||"general audience")+".","Tone: "+(body.tone||"clear and engaging")+".","Key points: "+(body.points||"")+".","Write a strong hook, useful main content and a clear call to action.","Use platform-appropriate length and formatting. Do not invent facts, testimonials, statistics or guarantees.","Return only the finished draft with suggested hashtags at the end."].join("\\n").slice(0,MAX_PROMPT);
}
export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"method_not_allowed"});}
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY,gemini=process.env.GEMINI_API_KEY;
  if(!url||!key)return res.status(503).json({error:"backend_not_configured",message:"Authentication service is not configured."});
  const auth=req.headers.authorization||"";
  if(!auth.startsWith("Bearer "))return res.status(401).json({error:"unauthorized",message:"Sign in to use AI generation."});
  try{const check=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:auth}});if(!check.ok)return res.status(401).json({error:"invalid_session",message:"Your session expired. Please sign in again."});}
  catch{return res.status(502).json({error:"auth_unavailable",message:"Could not verify your session."});}
  if(!gemini)return res.status(503).json({error:"gemini_not_configured",message:"Gemini is not activated yet. Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables. Never put the key in browser code."});
  const prompt=buildPrompt(req.body||{});
  if(!prompt)return res.status(400).json({error:"invalid_prompt",message:"Enter a topic or prompt."});
  try{
    const model=process.env.GEMINI_MODEL||"gemini-2.5-flash-lite";
    const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":gemini},body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:1400}})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)return res.status(response.status===429?429:502).json({error:"gemini_request_failed",message:data.error?.message||"Gemini could not complete this request."});
    const text=(data.candidates||[]).flatMap(c=>c.content?.parts||[]).map(p=>p.text||"").join("\\n").trim();
    if(!text)return res.status(502).json({error:"empty_ai_response",message:"Gemini returned no text. Please retry."});
    return res.status(200).json({text,model,provider:"Gemini"});
  }catch{return res.status(502).json({error:"gemini_unavailable",message:"Gemini service is temporarily unavailable."});}
}