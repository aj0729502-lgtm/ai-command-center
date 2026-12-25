const MAX_PROMPT=8000;
function buildPrompt(body){
  if(typeof body.prompt==="string"&&body.prompt.trim())return body.prompt.trim().slice(0,MAX_PROMPT);
  const topic=typeof body.topic==="string"?body.topic.trim():"";
  if(!topic)return "";
  const format=typeof body.format==="string"?body.format:"social media post";
  const audience=typeof body.audience==="string"?body.audience:"general audience";
  const tone=typeof body.tone==="string"?body.tone:"clear and engaging";
  const points=typeof body.points==="string"?body.points:"";
  return [
    "You are a senior social media strategist and copywriter.",
    "Create one high-quality "+format+" about: "+topic,
    "Target audience: "+audience+".",
    "Tone: "+tone+".",
    "Key points: "+points+".",
    "Write a strong hook, useful main content and a clear call to action.",
    "Use platform-appropriate length and formatting. Do not invent facts, testimonials, statistics or guarantees.",
    "Return only the finished draft, with suggested hashtags at the end."
  ].join("\\n").slice(0,MAX_PROMPT);
}
export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"method_not_allowed"});}
  const gemini=process.env.GEMINI_API_KEY;
  if(!gemini)return res.status(503).json({error:"gemini_not_configured",message:"Gemini is not activated yet. Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables. Never put the key in browser code."});
  const prompt=buildPrompt(req.body||{});
  if(!prompt)return res.status(400).json({error:"invalid_prompt",message:"Enter a topic or prompt."});
  try{
    const model="gemini-3.5-flash-lite";
    const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{
      method:"POST",
      headers:{"Content-Type":"application/json","x-goog-api-key":gemini},
      body:JSON.stringify({contents:[{role:"user",parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:1400}})
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok)return res.status(response.status===429?429:502).json({error:"gemini_request_failed",message:data.error?.message||"Gemini could not complete this request."});
    const text=(data.candidates||[]).flatMap(c=>c.content?.parts||[]).map(p=>p.text||"").join("\\n").trim();
    if(!text)return res.status(502).json({error:"empty_ai_response",message:"Gemini returned no text. Please retry."});
    return res.status(200).json({text,model,provider:"Gemini"});
  }catch{return res.status(502).json({error:"gemini_unavailable",message:"Gemini service is temporarily unavailable."});}
}