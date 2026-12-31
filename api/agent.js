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
  const image=req.body?.image||null;
  if(!prompt||prompt.length>8000)return res.status(400).json({error:"Please enter a task (maximum 8,000 characters)."});
  const parts=[{text:prompt}];
  if(image){
   const mime=String(image.mimeType||"");
   const data=String(image.data||"").replace(/^data:[^;]+;base64,/,"");
   if(!["image/jpeg","image/png","image/webp"].includes(mime))return res.status(400).json({error:"Use a JPEG, PNG or WebP image."});
   if(data.length>2800000||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data))return res.status(413).json({error:"Image is too large or invalid. Please capture a smaller image."});
   parts.push({inlineData:{mimeType:mime,data}});
  }
  const systemText=image
   ?"You are Lumina 360 AI Mirror, a respectful visual-style assistant. Analyze only visible, non-sensitive details in the supplied image. Offer general, non-medical skincare, grooming, lighting, camera-framing and styling suggestions. Do not infer identity, age, ethnicity, religion, health status, diagnosis, personality or other sensitive traits. Do not diagnose skin conditions or claim certainty. Mention that lighting and camera quality affect appearance, and advise a qualified clinician for medical concerns. Be kind, practical and concise."
   :"You are Lumina 360, a women-first AI lifestyle and creative workspace copilot. Help users with everyday lifestyle ideas, learning, personal organisation, beauty and style inspiration, creator content, social campaigns, brand planning, and practical digital workflows. Adapt your answer to the user’s stated goals; never assume sensitive personal traits. For health questions, provide general evidence-aware education only, do not diagnose, prescribe, or replace a qualified clinician, and encourage urgent professional help for emergencies. For social content, tailor drafts to the selected platforms and clearly separate each version. Never claim you published, connected, scheduled, scanned, or accessed analytics unless verified. Prepare drafts and plans only; never ask users to paste passwords or API secrets. Do not invent brand facts, customer data, research findings, or metrics. Be warm, concise, respectful, and actionable.";
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({systemInstruction:{parts:[{text:systemText}]},contents:[{role:"user",parts}],generationConfig:{temperature:.55,maxOutputTokens:1800},...(webResearch&&!image?{tools:[{google_search:{}}]}:{})}),signal:AbortSignal.timeout(45000)});
  const data=await r.json();if(!r.ok)return res.status(502).json({error:data?.error?.message||"AI provider request failed."});
  const output=(data.candidates||[]).flatMap(c=>c.content?.parts||[]).map(p=>p.text||"").join("\n");
  if(!output)return res.status(502).json({error:"The AI returned an empty response. Please retry."});
  const grounding=(data.candidates||[]).flatMap(c=>c.groundingMetadata?.groundingChunks||[]).map(x=>x.web).filter(x=>x?.uri).map(x=>({title:x.title||x.uri,url:x.uri}));
  return res.status(200).json({text:output,model:"gemini-2.5-flash",sources:grounding});
 }catch(e){return res.status(502).json({error:"AI service is temporarily unavailable. Please retry shortly."});}
};