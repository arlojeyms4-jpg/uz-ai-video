const express=require("express");
const multer=require("multer");
const path=require("path");
const fs=require("fs");
const crypto=require("crypto");
const app=express(),PORT=process.env.PORT||3000;
const API="https://avoz.uz/v1";
const voiceKey=()=>process.env.AVOZ_API_KEY;
const upload=multer({dest:path.join(__dirname,"uploads"),limits:{fileSize:10*1024*1024},
 fileFilter:(_r,f,cb)=>["image/jpeg","image/png","image/webp"].includes(f.mimetype)?cb(null,true):cb(new Error("Faqat JPG, PNG yoki WEBP surat yuklang."))});
app.use(express.json({limit:"64kb"}));
app.use(express.static(path.join(__dirname,"public")));
app.get("/api/health",(_r,s)=>s.json({ok:true,app:"UZ AI VIDEO",stage:"voice-integration",voiceConfigured:Boolean(voiceKey()),voiceProvider:"Avoz",videoConfigured:Boolean(process.env.VIDEO_API_KEY),imageConfigured:Boolean(process.env.IMAGE_API_KEY)}));
app.get("/api/balance",async(_req,res)=>{
 const key=voiceKey();if(!key)return res.status(503).json({error:"AVOZ_API_KEY hali Render sozlamalariga kiritilmagan."});
 try{const r=await fetch(API+"/balance",{headers:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(20000)});const d=await r.json().catch(()=>({}));if(!r.ok)return res.status(r.status).json({error:d.error?.message||"Balansni tekshirib bo'lmadi."});res.json({credits:d.credits,tts_chars:d.tts_chars});}
 catch(e){res.status(502).json({error:"Avoz bilan bog'lanib bo'lmadi."});}
});
app.post("/api/tts",async(req,res)=>{
 const key=voiceKey();if(!key)return res.status(503).json({error:"Avoz API kaliti Render sozlamalariga kiritilmagan."});
 const input=String(req.body.text||"").trim(),voice=String(req.body.voice||"ayol");
 if(!input||input.length>5000)return res.status(400).json({error:"Matn 1 dan 5000 belgigacha bo'lishi kerak."});
 if(!["ayol","erkak"].includes(voice))return res.status(400).json({error:"Ovoz tanlovi noto'g'ri."});
 try{
  const r=await fetch(API+"/audio/speech",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({input,voice,response_format:"mp3",style:"oddiy"}),signal:AbortSignal.timeout(120000)});
  if(!r.ok){const d=await r.json().catch(()=>({}));return res.status(r.status).json({error:d.error?.message||d.message||"Avoz ovoz yaratishda xatolik berdi.",code:d.error?.code||null});}
  const audio=Buffer.from(await r.arrayBuffer());res.set("Content-Type","audio/mpeg");res.set("Content-Disposition",'inline; filename="uz-ai-voice.mp3"');
  const charged=r.headers.get("Avoz-Chars");if(charged)res.set("X-Avoz-Chars",charged);res.send(audio);
 }catch(e){res.status(502).json({error:"Avoz xizmatiga ulanishda xatolik: "+e.message});}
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
