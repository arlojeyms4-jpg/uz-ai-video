const express=require("express");
const multer=require("multer");
const path=require("path");
const fs=require("fs");
const app=express(), PORT=process.env.PORT||3000;
const upload=multer({dest:path.join(__dirname,"uploads"),limits:{fileSize:10*1024*1024},
 fileFilter:(_r,f,cb)=>["image/jpeg","image/png","image/webp"].includes(f.mimetype)?cb(null,true):cb(new Error("Faqat JPG, PNG yoki WEBP surat yuklang."))});
app.use(express.static(path.join(__dirname,"public")));
app.get("/api/health",(_r,s)=>s.json({ok:true,app:"UZ AI VIDEO",stage:"starter"}));
app.post("/api/create-video",upload.single("photo"),(req,res)=>{
 const topic=String(req.body.topic||"").trim(),duration=Number(req.body.duration||15);
 if(!topic)return res.status(400).json({error:"Video mavzusini kiriting."});
 if(![15,30,45].includes(duration))return res.status(400).json({error:"Davomiylik noto'g'ri."});
 if(!req.file)return res.status(400).json({error:"Surat yuklang."});
 const photoName=req.file.originalname;fs.unlink(req.file.path,()=>{});
 res.status(202).json({accepted:true,message:"So'rov qabul qilindi. AI xizmatlari hali ulanmagan.",
 job:{topic,duration,voice:req.body.voice,format:req.body.format,photoName,
 providersConfigured:{aisha:Boolean(process.env.AISHA_API_KEY),video:Boolean(process.env.VIDEO_API_KEY),image:Boolean(process.env.IMAGE_API_KEY)},
 nextStep:"Aisha TTS va AI video API adapterlarini ulash"}});
});
app.use((e,_r,s,_n)=>s.status(400).json({error:e.message||"Noto'g'ri so'rov."}));
app.listen(PORT,()=>console.log("UZ AI VIDEO server "+PORT+" portda ishga tushdi"));
