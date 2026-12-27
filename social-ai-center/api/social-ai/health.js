export default function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  const geminiConfigured=Boolean(process.env.GEMINI_API_KEY);
  return res.status(200).json({
    service:"Social AI Center API",
    version:"1.1.0",
    status:"online",
    mode:"integration-pending",
    capabilities:{
      contentDrafts:"browser-local-or-supabase-cloud-after-auth",
      campaignProposals:"browser-local-or-supabase-cloud-after-auth",
      queueProposals:"browser-local-or-supabase-cloud-after-auth",
      aiGeneration:geminiConfigured?"server-key-configured-not-live-tested":"disabled-missing-server-key",
      publishing:"disabled-until-oauth-credentials",
      adCampaigns:"proposal-only",
      payments:"not-configured"
    },
    message:"Account-backed drafts and proposals can sync to Supabase after sign-in. AI generation and live publishing remain unavailable until their server credentials and provider connections are configured and tested."
  });
}
