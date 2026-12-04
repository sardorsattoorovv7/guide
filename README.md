# GoSilk Travel

React 19 + TypeScript + Vite/Vinext, Cloudflare Workers, D1 va R2 asosidagi sayohat sayti. Bitta krem, to‘q ko‘k va oltin rangli rejim. O‘zbek, ingliz, rus, fransuz, italyan va ispan tillari mavjud.

## Mijoz uchun

- Manzil va davomiylik bo‘yicha qidiruv, tur galereyasi, to‘liq matn, dastur va asosiy narxga kiradigan xizmatlar.
- Odamlar soni va qo‘shimcha xizmatlar o‘zgarganda darhol hisoblanadigan jami summa hamda bir kishiga narx. Barcha summalar bir xil standart o‘lchamda.
- Asosiy narx — **bir kishi uchun butun tur**. Qo‘shimchalar — tanlangan xizmat kunlari uchun. Xizmat kunlari soni 1 dan tur davomiyligigacha.
- Transport — **guruh uchun kunlik**: 1–3 kishiga $50; 4–6 kishiga $80; 7 va undan ko‘p kishiga $120. Chiptalar — kishi/kun $30, ovqatlanish — kishi/kun $10. Har bir turda admin bu tariflarni o‘zgartirishi yoki xizmatni o‘chirishi mumkin.
- Misol: 6 kishi, $199 asosiy narx, 2 kun va uchala qo‘shimcha: 6×199 + 2×80 + 6×2×30 + 6×2×10 = **$1834 jami**, **$305.67 bir kishiga**. Hisob AQSH sentida bajariladi; bo‘lish natijasi ko‘rsatishda ikki xonagacha yaxlitlanadi.
- So‘rov yuborilganda server turning amaldagi narxidan mustaqil qayta hisoblaydi. Hisob va tanlovlar bazada saqlanadi; mijoz yuborgan jami summaga ishonilmaydi. Hozir onlayn to‘lov yo‘q.
- Saytga yozilgan sharhlar umumiy bazada saqlanadi. Reyting `AVG(rating)` orqali faqat o‘chirilmagan sharhlardan chiqadi. Filtr va sahifalash umumiy bahoni o‘zgartirmaydi. Yulduzchalar kasrli bahoni ham ko‘rsatadi.
- Aloqa formasi va tur so‘rovlari admin panelga keladi. WhatsApp’da davom ettirish havolasi bor. Avtomatik email yoki Telegram bildirishnomasi ulanmagan.

## Admin panel: /admin

Kirish emaili `gosilktravel@gmail.com`. Parol kodda saqlanmaydi. Hostingning maxfiy runtime qiymatlarida `ADMIN_EMAIL` va `ADMIN_PASSWORD_HASH` sozlanadi. Shu loyihaning tayyor nashrida foydalanuvchi belgilagan kirish ma’lumotlari sozlangan.

Admin quyidagilarni boshqaradi:

- Tur qo‘shish, nusxalash, tahrirlash, qoralama, e’lon va arxiv holatlari. Arxivdagi tur saytda ko‘rinmaydi va qayta tiklanadi.
- Olti tilning har birida nom, shahar, qisqa tavsif, xatboshili to‘liq matn, dastur va narxga kiradigan xizmatlar. Barcha olti til to‘ldirilgach e’lon qilish mumkin. Qoralamada tugallanmagan tarjimalarni saqlash mumkin.
- Asosiy narx, kunlar, transportning uch tarifi, chiptalar, ovqatlanish va ularning mavjudligi.
- 12 tagacha rasm, yuklash, URL orqali qo‘shish, tartibini almashtirish va olib tashlash. Birinchi rasm kartochkada chiqadi.
- Sharhni o‘chirish va tiklash; bu amallar ommaviy reytingga darhol ta’sir qiladi.
- So‘rovlar: ism, aloqa, sana, matn va tur kalkulyatoridagi alohida xarajatlar.
- Saytning barcha asosiy bo‘limlari va kalkulyator matnlari, olti tilda.
- Logo, brauzer belgisi, fon rasmi, muqobil video, poster, manzillar rasmlari va aloqa havolalari.

Admin sessiyasi 12 soat amal qiladi; faqat token xeshi D1’da saqlanadi. Cookie HttpOnly va SameSite=Strict, HTTPS’da Secure. Kirish urinishlari cheklangan. Barcha admin yozish API’lari sessiya va bir xil originni tekshiradi. Sites tashqi kirish siyosati bu admin qatlamidan alohida saqlanadi.

## Registon rasmi, logo va ijtimoiy tarmoqlar

Bosh ekranda `public/images/original-0.jpg` dagi Registonning haqiqiy fotosurati ko‘rsatiladi. 3D maket va unga tegishli Three.js kodi olib tashlangan. Oldingi fon sozlamalari ham shu rasmga yangilanadi. Admin paneldan rasmni almashtirish mumkin.

Asl PNG `public/images/gosilk-logo.png` da saqlangan. Saytda oq fonsiz, haqiqiy vektor yo‘llaridan tuzilgan `gosilk-logo.svg` yagona rasm sifatida chiqadi. Brauzer belgisi — yozuvsiz emblema: `/favicon.svg?v=2`. Open Graph va Apple belgisi uchun shaffof PNG variantlari bor. Oldingi standart PNG sozlamasi SVGga avtomatik o‘tadi; admin kiritgan boshqa logolar saqlanadi. Tayyorlash tafsilotlari `design/logo-preparation.md` da.

Instagram, Telegram va WhatsApp uchun Simple Icons’dan olingan haqiqiy brend SVG shakllari mahalliy kodga kiritilgan. Manba va CC0 litsenziya havolalari `public/brand-icons/README.md` da. Brend belgilari tegishli egalariga tegishli.

## Lokal ishga tushirish

Node.js 22.13 yoki yangiroq kerak.

```sh
npm ci
npm run build
```

Yangi lokal bazada quyidagi migratsiyalarni bir marta, tartib bilan bajaring:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_loose_gabe_jones.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_workable_wasp.sql
```

Admin uchun parol xeshini tayyorlang (Python 3, standart kutubxona):

```sh
python scripts/hash-admin-password.py
```

Chiqqan xeshni `.dev.vars` dagi `ADMIN_PASSWORD_HASH` qiymatiga, emailni `ADMIN_EMAIL` qiymatiga yozing. Xeshda `$` bo‘lgani sababli qiymatni JSON qo‘shtirnoqlari bilan o‘rang. `.dev.vars` Git’ga kirmaydi. Xesh va parolni frontendga yoki hosting manifestiga yozmang. Keyin:

```sh
npm run dev
```

ChatGPT Work’da boshqariladigan `sites-preview start <repo>` ishlatiladi. Birinchi muvaffaqiyatli admin kirishida boshlang‘ich uchta tur va matnlar odatiy ma’lumot yozish orqali yaratiladi. Migratsiyalar faqat sxema yaratadi. Barcha turlar arxivlangan bo‘lsa, sayt ularni qayta avtomatik chiqarib yubormaydi.

## Saqlash va nashr

`.openai/hosting.json` ichidagi `d1: "DB"`, `r2: "BUCKET"` barqaror xizmatlarga ulanishni bildiradi. Migratsiyalar Sites nashrida qo‘llanadi. Lokal va nashr bazalari alohida. JPG/PNG/WebP/AVIF 8 MB gacha, MP4/WebM 30 MB gacha; fayl imzosi serverda tekshiriladi. R2 fayllari `/media/<id>` orqali chiqadi; video uchun byte-range so‘rovlari qo‘llanadi.

Boshqa hostingga ko‘chirganda Workers, D1, R2 va ikkita maxfiy admin qiymatini o‘sha muhitda sozlash kerak. Frontendni yolg‘iz statik hostingga qo‘yish admin va ma’lumot saqlash qismini ishga tushirmaydi.

## Tekshirish

```sh
npm test
npx tsc --noEmit
npm run build
```

Testlar tillar tuzilmasi, forma tekshirishlari, transport chegara sonlari, qo‘shimcha kunlar, summalar va katalogning e’lon qilish shartlarini qamrab oladi. Mahalliy UI’da admin kirishi, tur narxining saytda o‘zgarishi, so‘rov hisobining saqlanishi va sharh o‘chirish/tiklash bilan o‘rtacha bahoning yangilanishi tekshirilgan. Nashr bazasiga sinov sharhlari kiritilmaydi.
