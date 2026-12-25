module.exports = (req,res) => {
 res.setHeader("Cache-Control","no-store");
 const configured=Boolean(process.env.GEMINI_API_KEY&&process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY);
 res.status(200).json({status:"ok",app:"AI Command Center",version:"0.5.0",aiConfigured:configured,accountSystem: Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY),integrations:"not_connected"});
};