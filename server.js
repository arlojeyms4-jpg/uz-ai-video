const express=require("express");
const multer=require("multer");
const path=require("path");
const fs=require("fs");
const crypto=require("crypto");
const app=express(),PORT=process.env.PORT||3000;
const API="https://api.voicelab.uz";
const voiceKey=()=>process.env.VOICELAB_API_KEY||process.env.AISHA_API_KEY;
const upload=multer({dest:path.join(__dirname,"uploads"),limits:{fileSize:10*1024*1024},
 fileFilter:(_r,f,cb)=>["image/jpeg","image/png","image/webp"].includes(f.mimetype)?cb(null,true):cb(new Error("Faqat JPG, PNG yoki WEBP surat yuklang."))});
app.use(express.json({limit:"64kb"}));
app.use(express.static(path.join(__dirname,"public")));
app.get("/api/health",(_r,s)=>s.json({ok:true,app:"UZ AI VIDEO",stage:"voice-integration",voiceConfigured:Boolean(voiceKey()),videoConfigured:Boolean(process.env.VIDEO_API_KEY),imageConfigured:Boolean(process.env.IMAGE_API_KEY)}));
app.get("/api/voices",async(req,res)=>{
 const key=voiceKey();if(!key)return res.status(503).json({error:"Render sozlamalarida AISHA_API_KEY yoki VOICELAB_API_KEY topilmadi."});
 try{
  const lang=String(req.query.language||"uz");
  const r=await fetch(API+"/v1/voices?language="+encodeURIComponent(lang),{headers:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(25000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)return res.status(r.status).json({error:data.message||data.error?.message||"Ovozlar ro'yxatini olishda xatolik."});
  res.json(data);
 }catch(e){res.status(502).json({error:"VoiceLab bilan bog'lanib bo'lmadi: "+e.message});}
});
app.post("/api/tts",async(req,res)=>{
 const key=voiceKey();if(!key)return res.status(503).json({error:"VoiceLab API kaliti Render'da topilmadi."});
 const text=String(req.body.text||"").trim(),voice_id=String(req.body.voice_id||"").trim(),language=String(req.body.language||"uz");
 if(!text||text.length>5000)return res.status(400).json({error:"Matn 1 dan 5000 belgigacha bo'lishi kerak."});
 if(!voice_id)return res.status(400).json({error:"Ovoz tanlanmagan."});
 try{
  const idem=crypto.randomUUID();
  const r=await fetch(API+"/v1/tts",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":idem},body:JSON.stringify({text,language,voice_id,speed:1}),signal:AbortSignal.timeout(130000)});
  if(r.status===200){res.set("Content-Type","audio/wav");res.set("Content-Disposition",'inline; filename="uz-ai-voice.wav"');return res.send(Buffer.from(await r.arrayBuffer()));}
  let job=await r.json().catch(()=>({}));
  if(r.status!==202)return res.status(r.status).json({error:job.message||job.error?.message||"Ovoz yaratishda xatolik.",details:job.error?.code});
  let wait=Math.max(1,Number(r.headers.get("Retry-After")||1));
  for(let i=0;i<24;i++){
   await new Promise(resolve=>setTimeout(resolve,Math.min(wait,5)*1000));
   const p=await fetch(API+job.status_url,{headers:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(25000)});
   job=await p.json().catch(()=>({}));
   if(!p.ok)return res.status(p.status).json({error:"Ovoz holatini tekshirib bo'lmadi."});
   if(job.status==="failed")return res.status(502).json({error:job.error?.message||"Ovoz yaratilmadi."});
   if(job.status==="completed"&&job.audio_url){
    const a=await fetch(job.audio_url,{signal:AbortSignal.timeout(60000)});
    if(!a.ok)return res.status(502).json({error:"Tayyor audio faylni yuklab bo'lmadi."});
    res.set("Content-Type","audio/wav");res.set("Content-Disposition",'inline; filename="uz-ai-voice.wav"');
    return res.send(Buffer.from(await a.arrayBuffer()));
   }
   wait=Math.min(wait*1.5,5);
  }
  return res.status(504).json({error:"Ovoz tayyorlanishi cho'zildi. Keyinroq qayta urinib ko'ring."});
 }catch(e){res.status(502).json({error:"VoiceLab xizmati bilan bog'lanishda xatolik: "+e.message});}
});
app.post("/api/create-video",upload.single("photo"),(req,res)=>{
 const topic=String(req.body.topic||"").trim(),duration=Number(req.body.duration||15);
 if(!topic){if(req.file)fs.unlink(req.file.path,()=>{});return res.status(400).json({error:"Video mavzusini kiriting."});}
 if(![15,30,45].includes(duration)){if(req.file)fs.unlink(req.file.path,()=>{});return res.status(400).json({error:"Davomiylik noto'g'ri."});}
 if(!req.file)return res.status(400).json({error:"Surat yuklang."});
 const photoName=req.file.originalname;fs.unlink(req.file.path,()=>{});
 res.status(202).json({accepted:true,message:"So'rov qabul qilindi. Hozircha to'liq video yaratish xizmati ulanmagan.",job:{topic,duration,voice:req.body.voice,format:req.body.format,photoName,providersConfigured:{voice:Boolean(voiceKey()),video:Boolean(process.env.VIDEO_API_KEY),image:Boolean(process.env.IMAGE_API_KEY)}}});
});
app.use((e,_r,s,_n)=>s.status(400).json({error:e.message||"Noto'g'ri so'rov."}));
app.listen(PORT,()=>console.log("UZ AI VIDEO server "+PORT+" portda ishga tushdi"));
