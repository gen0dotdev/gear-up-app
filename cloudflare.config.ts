// ตั้งค่า Cloudflare Workers ของ Gear Up (อ่านโดย @astrojs/cloudflare 15 และ cf CLI)
// ไฟล์นี้บอกว่าแอปใช้ "ของ" อะไรบน Cloudflare บ้าง (Binding) โค้ดเรียกผ่าน env.ชื่อ
// เช่น env.DB, env.BUCKET (import { env } from "cloudflare:workers")
// ตอน astro dev ทุกอย่างจำลองในเครื่อง (โฟลเดอร์ .cloudflare/state) ไม่ต้องมีบัญชี Cloudflare
import { bindings, defineConfig } from "cf/config"

// ctx.mode: "development" ตอน astro dev, "production" ตอน build และ deploy
export default defineConfig((ctx) => ({
  worker: {
    name: "gear-up-app",
    // Entrypoint ของ Astro 7 ไม่ต้องชี้ไปที่ dist/ เอง (AI และบทความเก่ายังเขียน dist/_worker.js)
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    compatibilityDate: "2026-12-01",
    observability: { enabled: true },
    env: {
      // ฐานข้อมูล D1 (SQLite): ตาราง Login ของ Better Auth และตารางของร้าน
      // id ใช้ตอน Deploy เท่านั้น ตอนนี้ยังไม่มีบัญชี จึงใส่ค่าชั่วคราวไว้
      DB: bindings.d1({ name: "gear-up", id: "00000000-0000-4000-8000-000000000000" }),
      // R2: เก็บรูปบริการ เช่น services/oil (คุณภูมิอัปโหลดจากหลังร้าน)
      BUCKET: bindings.r2({ name: "gear-up-photos" }),
      // ค่าที่ไม่ลับ (ค่าลับอยู่ใน .dev.vars และ cf workers secrets) ว่างไว้ = ใช้ Origin ของคำขอ
      BETTER_AUTH_URL: bindings.text(""),
      // เวลาที่แอปถือว่าเป็น "ตอนนี้" (src/server/clock.ts) ว่างไว้ = เวลาจริง
      // ตอน dev ตั้งเป็นเย็นวันจันทร์ 16 พ.ย. 2026 ให้ตรงกับข้อมูลตัวอย่าง หน้าร้านจึงแสดงรอบของวันอังคาร
      NOW: bindings.text(ctx.mode === "development" ? "2026-11-16T18:00:00+07:00" : ""),
      // ค่าลับ: ในเครื่องอยู่ใน .dev.vars บน Cloudflare ตั้งด้วย cf workers secrets update
      BETTER_AUTH_SECRET: bindings.secret(),
    },
  },
}))
