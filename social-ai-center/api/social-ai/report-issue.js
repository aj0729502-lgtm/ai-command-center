export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="POST"){res.setHeader("Allow","POST");return res.status(405).json({error:"method_not_allowed"});}
  const supabaseUrl=process.env.SUPABASE_URL,publishableKey=process.env.SUPABASE_PUBLISHABLE_KEY,githubToken=process.env.GITHUB_ISSUES_TOKEN;
  if(!supabaseUrl||!publishableKey)return res.status(503).json({error:"auth_not_configured",message:"Account verification is not configured."});
  const auth=req.headers.authorization||"";
  if(!auth.startsWith("Bearer "))return res.status(401).json({error:"unauthorized",message:"Sign in before submitting a report."});
  try{
    const check=await fetch(supabaseUrl+"/auth/v1/user",{headers:{apikey:publishableKey,Authorization:auth}});
    if(!check.ok)return res.status(401).json({error:"invalid_session",message:"Your session is invalid. Please sign in again."});
  }catch{return res.status(502).json({error:"auth_unavailable",message:"Could not verify your account."});}
  const body=req.body||{},description=typeof body.description==="string"?body.description.trim():"";
  if(description.length<12||description.length>4000)return res.status(400).json({error:"invalid_description",message:"Describe the issue in 12 to 4000 characters."});
  if(!githubToken)return res.status(503).json({error:"reporting_not_configured",message:"Problem reporting is ready, but the private GitHub connection is not configured yet. Add GITHUB_ISSUES_TOKEN in Vercel Environment Variables."});
  const page=typeof body.page==="string"?body.page.slice(0,500):"Not provided";
  const userAgent=typeof body.userAgent==="string"?body.userAgent.slice(0,300):"Not provided";
  const issueBody=["## User report",description,"","## Diagnostics","- Page: "+page,"- Browser: "+userAgent,"- Submitted: "+new Date().toISOString(),"","Please investigate, reproduce, propose a fix, and run tests. Do not expose secrets or publish content while fixing."].join("\n");
  try{
    const response=await fetch("https://api.github.com/repos/aj0729502-lgtm/ai-command-center/issues",{method:"POST",headers:{Authorization:"Bearer "+githubToken,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:JSON.stringify({title:"[Social AI Center] User-reported issue",body:issueBody,labels:["bug"]})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)return res.status(response.status===401||response.status===403?503:502).json({error:"github_issue_failed",message:data.message||"GitHub could not create the issue. Check token permissions."});
    return res.status(201).json({ok:true,issueNumber:data.number,issueUrl:data.html_url});
  }catch{return res.status(502).json({error:"github_unavailable",message:"GitHub issue service is temporarily unavailable."});}
}