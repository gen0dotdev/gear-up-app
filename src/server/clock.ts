// "ตอนนี้กี่โมง" มาจากที่เดียว (แนวเดียวกับ clock.ts ของ gear-up-api)
// ข้อมูลตัวอย่างเป็นวันที่ 16-17 พ.ย. 2026: ตอน astro dev ค่า NOW ใน cloudflare.config.ts ทำให้แอปคิดว่าตอนนี้เป็นเย็นวันจันทร์
// ตอน Build และ Deploy ค่า NOW ว่าง แอปจึงใช้เวลาจริง
import { env } from "cloudflare:workers"

export function now(): Date {
  if (!env.NOW) return new Date()
  const at = new Date(env.NOW)
  if (Number.isNaN(at.getTime())) throw new Error(`NOW ไม่ใช่วันเวลาที่ถูกต้อง: ${env.NOW}`)
  return at
}
