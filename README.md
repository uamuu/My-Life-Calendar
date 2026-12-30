# My Life Calendar

พื้นที่ส่วนตัวสำหรับวางแผนและเก็บความทรงจำ ใช้เวลาไทยเสมอ

## ทดลองในเครื่อง

1. ใช้ Node.js 24 และ Chrome เปิด Start-Calendar.cmd ระบบติดตั้งแพ็กเกจครั้งแรก ทดสอบ สร้างแอป แล้วเปิดเว็บในเครื่อง
2. ถ้าไม่มี .env.local เว็บที่ 127.0.0.1 ใช้ IndexedDB เฉพาะเบราว์เซอร์และพอร์ตนั้น ไม่มีการล็อกอิน ใช้ข้อมูลทดสอบเท่านั้น
3. เลือกวันที่แล้วกดเพิ่มรายการ วันหยุดมีผลกับทุก Countdown แบบวันทำงาน นับหลังวันนี้ถึงวันปลายทาง รวมวันปลายทางถ้าทำงาน เลือกอารมณ์เดิมซ้ำเพื่อล้างค่า
4. สำรองข้อมูลในตั้งค่าเป็น JSON รวมรูป อ่านได้โดยไม่ต้องใช้รหัสผ่าน เก็บไว้ในพื้นที่ปลอดภัย การนำเข้าจะเขียนทับรหัสตรงกันและคงรายการอื่นไว้ โหมดทดลองแยกจากบัญชีจริง ต้อง Export ก่อนเปลี่ยนโหมดแล้ว Import หลังเข้าสู่ระบบหากต้องการย้ายข้อมูล

## ตั้งค่า Supabase เฉพาะโปรเจกต์ใหม่

1. ใช้บัญชีที่มีอยู่ เข้า [Dashboard](https://supabase.com/dashboard) เลือกองค์กร Free ที่ยังสร้างโปรเจกต์ฟรีได้ สร้าง My-Life-Calendar แยกต่างหาก หากต้องสมัครหรือชำระเงินให้หยุดก่อน เก็บรหัสฐานข้อมูลไว้ในตัวจัดการรหัสผ่าน
2. ใน Authentication ปิด [Allow new users to sign up](https://supabase.com/docs/guides/auth/general-configuration) และ anonymous sign-ins ใช้เฉพาะ Email/password เพิ่มบัญชีเจ้าของผ่าน Users และยืนยันอีเมล คัดลอก User UUID
3. เปิด SQL Editor ของโปรเจกต์ใหม่เท่านั้น วางเนื้อหา supabase/schema.sql แทน OWNER_UUID ทุกตำแหน่งใน Editor แล้ว Run ครั้งเดียว ตรวจว่า entries เปิด RLS และ memories เป็น Private ไม่มี policy อื่นที่เปิดอ่านหรือเขียน
4. สร้าง .env.local ในโฟลเดอร์นี้โดยใช้ Project URL กับ [Publishable key](https://supabase.com/docs/guides/api/api-keys) สองบรรทัดดังนี้

       VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
       VITE_SUPABASE_KEY=sb_publishable_REPLACE

   ห้ามใช้ secret, service_role, database password หรือ token ส่วนตัว ค่า VITE จะอยู่ในไฟล์เว็บที่เปิดอ่านได้
5. ปิดเซิร์ฟเวอร์เดิม เปิด Start-Calendar.cmd ใหม่ ทดสอบด้วยข้อมูลสมมติ ตรวจว่ารหัสผิดเข้าไม่ได้ เจ้าของเข้าได้ และการปิดรับสมัครมีผล
6. เปิดอีกโปรไฟล์เบราว์เซอร์ เข้าบัญชีเดียวกัน ทดลองเพิ่ม แก้ไข ลบกิจกรรมและบันทึกแนบรูป ดูการซิงก์ภายในประมาณ 30 วินาทีหรือกดสถานะซิงก์ ทดสอบแก้ข้อมูลเดียวกันตอนออฟไลน์แล้วต่อใหม่และเลือกฉบับที่ต้องการ
7. ตรวจการปฏิเสธด้วยบัญชีทดสอบชั่วคราวที่สร้างจาก Dashboard เท่านั้น ตรวจว่า RPC is_calendar_owner คืน false, REST อ่าน entries ไม่ได้ข้อมูลและเขียนไม่ได้ และ Storage ดาวน์โหลดรูปเจ้าของไม่ได้ทั้งขณะใช้บัญชีอื่นและไม่ได้ล็อกอิน ลบบัญชีทดสอบหลังตรวจเสร็จ อย่าเปิดสมัครสาธารณะ

## เปิด Pages หลังทดสอบจริงเท่านั้น

1. Repository Settings → Secrets and variables → Actions → Variables เพิ่ม Repository variables ทั้งสองชื่อตาม .env.local ใช้เฉพาะค่าที่เผยแพร่ได้
2. Settings → Pages → Build and deployment → Source เลือก [GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. Actions → Calendar Pages → Run workflow เลือก main และยืนยันผลการทดสอบ ระบบจะ build และเผยแพร่เฉพาะ dist ไม่มีการ Deploy อัตโนมัติเมื่อ push
4. เปิด https://uamuu.github.io/My-Life-Calendar/ แล้วลอง #calendar และ #journal กดรีเฟรช ตรวจ Login และทดสอบอีกอุปกรณ์ เปิดเมนูติดตั้งแอปใน Chrome หรือ Share → Add to Home Screen ใน Safari

## ขอบเขตข้อมูล

- ใช้อุปกรณ์และโปรไฟล์เบราว์เซอร์ที่เชื่อถือได้เท่านั้น ข้อมูล IndexedDB ไม่ได้เข้ารหัสในแอป ยังคงอยู่เมื่อออกจากระบบ เว็บไซต์ GitHub Pages อื่นบนโดเมนเดียวกันใช้ origin ร่วมกัน
- ต้องออนไลน์ตอนเข้าสู่ระบบครั้งแรก การเปิดออฟไลน์ในโหมดบัญชีใช้แท็บที่เคยยืนยันแล้วและเซสชันยังไม่หมดอายุ รูปจากอุปกรณ์อื่นต้องออนไลน์เพื่อดาวน์โหลด อย่าล้างข้อมูลเบราว์เซอร์ก่อนซิงก์หรือสำรอง
- รูปหนึ่งไฟล์ต่อรายการ JPEG/PNG/WebP ไม่เกิน 5 MiB การลบรายการซิงก์เป็นเครื่องหมายลบ รูปเก่าอาจยังอยู่ใน Private Storage ตรวจการใช้งานพื้นที่และสำรองก่อนจัดการไฟล์เก่า
- npm test ใช้ PostgreSQL ผ่าน PGlite กับตารางจำลองของ Auth และ Storage สำหรับ RLS ส่วน npm run sync ใช้บริการจำลองกับ Chrome สองบริบท ไม่ยืนยันระบบคลาวด์จริง
- npm run build แล้ว npm run browser สำหรับทดสอบเส้นทางย่อยและออฟไลน์ในเครื่องโดยไม่มี .env.local ก่อนเปิดคลาวด์ ใช้ npm run dev สำหรับพัฒนา

