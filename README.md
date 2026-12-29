# UZ AI VIDEO

## Render sozlamalari
- Build command: `npm install`
- Start command: `npm start`
- Health: `/api/health`

## VoiceLab ovoz API
Render Environment Variables ichida mavjud maxfiy kalitni `AISHA_API_KEY` yoki `VOICELAB_API_KEY` nomi bilan saqlang. Kod ikkala nomni ham taniydi. Kalitni GitHub yoki brauzer kodiga joylamang.

- `GET /api/voices?language=uz` — o'zbekcha ovozlar katalogi.
- `POST /api/tts` — matndan WAV ovoz yaratadi. JSON: `{"text":"...","voice_id":"voice_...","language":"uz"}`.
- Ovoz yaratish VoiceLab hisobidagi kreditlardan foydalanishi mumkin. Faqat foydalanuvchi so'rov yuborganda ishlaydi.

## Hozirgi holat
- Surat va video so'rovi qabul qilinadi.
- VoiceLab ovoz katalogi va TTS server yo'llari qo'shilgan.
- To'liq avtomatik ssenariy, rasmni jonlantirish, qo'shimcha AI sahnalar, subtitr, musiqa va MP4 montaj hali ulanmagan.
- Video va rasm yaratish uchun alohida provayder tanlash hamda API kalitlari kerak bo'ladi.
