# Sahasa Admin — บันทึกการวิเคราะห์เพื่อออกแบบ Database

> **📌 ไฟล์นี้คือจุดเริ่มต้น** เมื่อกลับมาทำงานต่อ ให้อ่านไฟล์นี้ก่อน
> สถานะ: **รอข้อมูลจากลูกค้า** (ดูหัวข้อที่ 7 คำถามค้างตอบ ซึ่งเป็น**รายการคำถามชุดเดียวของโปรเจกต์**)
> อัปเดตล่าสุด: 2026-11-28
>
> | ไฟล์ | ใช้เมื่อ |
> |---|---|
> | ไฟล์นี้ | ข้อมูลจริง ร่าง database คำถามค้างตอบ และขั้นตอนถัดไป |
> | [Requirements-Analysis.md](Requirements-Analysis.md) | ดูรายละเอียดฟังก์ชัน (FR 1–26) และตารางเทียบ FR→SRS (เสร็จแล้ว ไม่ต้องแก้) |

---

## 1. ไฟล์ข้อมูลที่ได้รับ

> path นับจาก `_requirements/` · ไฟล์ `.xlsx` ทั้งหมดอยู่ใน `Documents/` และ `Marketplace Order/` ซึ่ง**ไม่อยู่ใน git** (มีข้อมูลลูกค้าจริง) ต้องขอจาก cholcool

| ไฟล์ | เนื้อหา | หมายเหตุ |
|---|---|---|
| `Designs/sahasa-prototype.html` | UI prototype: 46 หน้าจอ, ประมาณ 30 modal, 10 เมนูตาม SRS, desktop (sidebar สีแดง) + mobile (bottom nav, bottom sheet), dark mode, ฟอนต์ IBM Plex Sans Thai | เพิ่มเมื่อ 2026-11-18 · ออกแบบโมดูล "รายการเคลื่อนไหว" เป็น**สต็อก** (คงเหลือ / รับเข้า-ปรับยอด / ประวัติ) แต่ติดป้าย draft · รูปแบบเลขเอกสารในตัวอย่าง: `ORD-000141`, `INV-2611-0042` |
| `Documents/Project Detail.xlsx` | Function Requirment, SRS (63 ข้อ), Database (ร่าง), API, Checklist, Timeline, **ต้องตอบก่อนออกแบบ** (คำตอบของลูกค้า) | ย้ายมาไว้ในโฟลเดอร์นี้เมื่อ 2026-11-18 วิเคราะห์ FR/SRS แล้วใน Requirements-Analysis.md |
| `Documents/เก็บข้อมูล Appsheet M.xlsx` | ออเดอร์ทั้งหมดจาก AppSheet ที่ใช้อยู่ตอนนี้ 2,996 รายการ (1 ก.ย. – 4 พ.ย.) | ระบบเดิม |
| `Marketplace Order/Shopee Order.toship.20260930_20261030.xlsx` | ออเดอร์ Shopee ที่รอส่ง 10 ออเดอร์ | export จาก Seller Centre |
| `Marketplace Order/Shopee Income.โอนเงินสำเร็จ.th.20260901_20260930.xlsx` | รายงานรายรับ Shopee เดือน ก.ย. 712 ออเดอร์ | ได้มาจากลูกค้า |
| `Marketplace Order/lazada order.xlsx` | ออเดอร์ Lazada 3 รายการ | |
| `Marketplace Order/Tik Tok S6b57….xlsx` | ⚠️ **ไม่ใช่ TikTok** เป็นรายงาน Transaction ของ **Lazada** เดือน ก.ย. | ชื่อไฟล์ผิด |
| — | ❌ ยังไม่มีไฟล์ของ TikTok Shop | ต้องขอเพิ่ม |

---

## 2. สิ่งที่รู้แล้ว (ยืนยันแล้ว)

- **บัญชีชำระ A / B ใน AppSheet = ประเภทบิล VAT / NOVAT** (ไม่ใช่บัญชีธนาคาร)
  - A = VAT: ออเดอร์ที่ขอใบกำกับภาษี 255 จาก 256 รายการเป็น A
  - B = NOVAT: ออเดอร์ที่ขอบิลเงินสดเป็น B ทั้งหมด
  - ออเดอร์ Marketplace เป็น B ทั้งหมด ส่วน Line/Facebook เป็น A เกือบทั้งหมด
- ร้าน Shopee: `khlongngaetofu` เงินโอนเข้าบัญชี บจก.สหัสา (กสิกรไทย)
- ทุก Marketplace ส่งของเอง (Seller Own Fleet / Dropshipping) ไม่ได้ใช้ขนส่งของ platform

**จากคำตอบลูกค้าและ SRS ฉบับอัปเดต (2026-11-18)** และผลต่อการออกแบบ
| เรื่อง | คำตอบ | ผลต่อ database |
|---|---|---|
| สินค้า (Q1) | มี 2 รายการ อนาคตอาจเพิ่ม ราคาและค่าส่งต่างกันตาม platform | `products` เพิ่มได้ไม่จำกัด + `price_tiers` และ `shipping_fees` แยกตามช่องทาง |
| ตัดรอบ (Q8) | เที่ยงทุกวัน ออเดอร์ตั้งแต่ 13:00 วันก่อน ถึง 10:00 วันนี้ อยู่รอบเที่ยงวันนี้ | `delivery_rounds` เก็บเวลาเริ่ม/สิ้นสุดรับออเดอร์ของรอบ (ยังต้องถามช่วง 10:00–13:00) |
| ส่งไม่ครบ (SRS 26) | แอดมินส่งใหม่ เพิ่มเลข tracking ใน Order เดิม | `shipments` 1 Order : หลาย shipment |
| ขนส่ง (Q26, Q28) | 5 วิธีขนส่งที่ใช้อยู่ ทุกเจ้ามี API และต้องคีย์เองได้ | `carriers` มีการตั้งค่า API + tracking มาได้ทั้งจาก API และการคีย์ |
| ลูกค้า (Q29, Q30) | เก็บทุกช่องทาง 1 คนมีหลายเบอร์ หลายที่อยู่ หลายข้อมูลใบกำกับ | `customers`, `customer_phones`, `customer_addresses`, `customer_tax_profiles` |
| สิทธิ์ (SRS 61) | สร้าง Role เองได้ กำหนดสิทธิ์และเมนูต่อ Role | `roles`, `permissions`, `role_permissions`, `role_menus` |
| Re-sync (SRS 47) | auto 3 ครั้ง ห่างขึ้นทีละ 10 นาที แล้วกดเองได้อีก 2 ครั้ง | `sync_jobs` เก็บ `auto_attempts`, `manual_attempts`, `next_retry_at` |
| ข้อมูลเก่า (Q31) | ย้ายเข้าระบบได้ | ต้องมีสคริปต์ย้ายและทำความสะอาดข้อมูล (ดูหัวข้อ 3) |
| TikTok (Q33) | จะเชื่อม แต่ยังไม่มีข้อมูล | ตาราง platform ต้องเป็นแบบกลาง ไม่ผูกกับคอลัมน์ของ Shopee |

---

## 3. ข้อค้นพบจากข้อมูล AppSheet (ระบบเดิม)

**ปริมาณ**: เฉลี่ยวันละประมาณ 50 ออเดอร์ วันที่มากที่สุด 179 ออเดอร์ ปีละประมาณ 18,000 ออเดอร์ (ข้อมูลน้อย)

**ช่องทาง**: Shopee 978, Line 771, Facebook 745, TikTok 404, Lazada 94 (มีค่าผิดปนคือ `Other` และ `ชำระแล้ว`)

**คอลัมน์และปัญหา**

| คอลัมน์ AppSheet | ความหมายจริง / ปัญหา |
|---|---|
| Date | **น่าจะเป็นวันส่ง ไม่ใช่วันสั่ง** (ช้ากว่าวันสั่งใน Shopee 2–3 วัน) และเก็บปีเป็น 2569 ในรูปแบบ ค.ศ. ถ้าย้ายตรงๆ ปีจะเพี้ยน 543 ปี |
| เลขที่ออเดอร์ | หลายรูปแบบ: `SHSC26L000011634`, `sh12345`, `laz1234567`, `tk12345` และรหัสสุ่มของ AppSheet **ไม่เก็บเลขออเดอร์ของ platform** |
| ชื่อติดต่อ | ออเดอร์ Shopee บางรายการใส่ username ผู้ซื้อ บางรายการใส่ชื่อจริง |
| บัญชีชำระ | = ประเภทบิล VAT/NOVAT |
| ยอดชำระ | บางแถวเป็นข้อความมีจุลภาค (`"2,550"`) **= ราคาสินค้าหลังส่วนลด + 50 บาท** (ถูก 300 จาก 337 ออเดอร์ Shopee ที่จับคู่ได้) ไม่ใช่ยอดที่ผู้ซื้อจ่ายจริง |
| จำนวนสั่งเต้าหู้ | **นับเป็นชิ้น** (10 = 1 แพ็ค) |
| จำนวนสั่งน้ำจิ้ม | เก็บเป็นข้อความ `น้ำจิ้ม1`, `น้ำจิ้ม2` … `น้ำจิ้ม44` |
| postcode / เบอร์โทร | มีตัวอักษรที่มองไม่เห็นปน (zero-width space) หลายรูปแบบ บางแถวใส่ 2 เบอร์ในช่องเดียว |
| ขนส่งที่ใช้ | มีแค่ `Inter` (2,955) และ `Other` (40) |
| หมายเหตุ | มีข้อมูลที่ควรเป็นฟิลด์: "ส่งเอง", "ส่งรถตู้", "ขอบิลเงินสด", "เคลม", "แยกส่ง 2 ที่", "โอนเกิน" |
| หมายเหตุภายในบริษัท | **ข้อมูลใบกำกับภาษีเขียนเป็นข้อความยาว** บางบริษัทสั่งซ้ำมากกว่า 170 ครั้ง |
| สลิป1–4 | แทบไม่มีข้อมูล (4 แถว) |

- ลูกค้าที่สั่งมากกว่า 1 ครั้ง: 259 ราย (นับจากเบอร์โทร)
- ออเดอร์ `Other` ที่ไม่มียอดเงิน: น่าจะเป็นเคลมหรือส่งของแทน (รอยืนยัน)

---

## 4. ข้อค้นพบจากไฟล์ Marketplace

### สินค้าและราคา (จาก Shopee / Lazada)
- **เต้าหู้คลองแงะ เนื้อคัสตาร์ด** แพ็ค 10 ชิ้น 2 kg
  - ⚠️ "แพ็ค 10 ชิ้น" เป็นแค่ชื่อ listing บน Shopee ในระบบ**นับและคิดราคาเป็นชิ้น**ทุกช่องทาง (ชีต `ราคาสินค้าและค่าขนส่ง`: บาท/ชิ้น, ชุด, ครั้ง) SKU บน platform แปลงเป็นชิ้นด้วย `sku_mappings.units_per_sku`
  - Shopee: ราคาตั้ง 350 ลดตามจำนวน (2 แพ็ค = แพ็คละ 300, 10 แพ็ค = แพ็คละ 280)
  - Lazada: 450 (รวมค่าส่ง +50 ที่ใส่เป็นตัวเลือกสินค้า)
- **น้ำจิ้มมะขามน้ำตาลตะโหนด** 400g ราคา 75 บาท (ขายแยก ไม่ใช่ของแถม)
- Shopee: ผู้ซื้อจ่ายค่าส่ง 150 บาท (บางออเดอร์ 30)

### Shopee Order export
- 1 บรรทัดต่อสินค้า แต่ยอดระดับออเดอร์ (ค่าคอม, ยอดรวม) ซ้ำอยู่ทุกบรรทัด → ต้องระวังไม่นับซ้ำตอนนำเข้า
- **ช่อง SKU ว่างทั้งหมด** → ควรตั้ง SKU ใน Shopee ก่อนทำการจับคู่อัตโนมัติ
- เบอร์โทรอยู่ในรูปแบบ `66xxxxxxxxx`

### Shopee Income (รายรับ ก.ย.)
- 3 ชีต: Summary / Income (1 แถวต่อออเดอร์) / Adjustment
- ยอดโอนทั้งเดือน **434,030 บาท** (ยอดขาย 475,700 ส่วนลดฝั่งร้าน −51,789 ค่าส่ง +101,160 ค่าธรรมเนียม −91,060)
- ค่าธรรมเนียมแยกเป็น: ค่าคอมมิชชั่น, ค่าคอม AMS (affiliate), ค่าธุรกรรมการชำระเงิน, ค่าธรรมเนียมโครงสร้างพื้นฐาน
- มีรายการปรับปรุง: คืนเงินหลังออเดอร์สำเร็จ −427 บาท
- **ความน่าเชื่อถือของไฟล์**:
  - ตัวเลขข้างในตรงกันทั้งหมด (ผลรวมทุกคอลัมน์ ยอดรายออเดอร์ และหน้า Summary)
  - แต่ไฟล์ถูกเปิดและบันทึกใหม่ด้วย Excel Online เมื่อ 10 พ.ย. จึงยืนยันจากไฟล์อย่างเดียวไม่ได้ว่าไม่ถูกแก้
  - วิธียืนยัน: เทียบยอด 434,030 บาทกับ statement ธนาคาร หรือกับข้อมูลจาก API

### Lazada
- ไฟล์ออเดอร์: มี `sellerSku`, `orderNumber`, `orderItemId`, ช่องขอใบกำกับภาษีและเลขผู้เสียภาษีของผู้ซื้อ
- ไฟล์ Transaction: ออเดอร์หนึ่งแตกเป็น 3 บรรทัดต่อสินค้า (Item Price Credit, Commission, Payment Fee) พร้อม VAT, WHT, statement และสถานะจ่ายเงิน
  - ตัวอย่าง: ขาย 450 ได้เงินจริง 363.32

---

## 5. แนวทางออกแบบ Database (ร่าง ยังไม่ final)

### หลักการ
- **MariaDB ของ Hostinger** (✅ ตัดสินใจแล้ว 2026-11-13 ดูข้อปรับสำหรับ MariaDB ในหัวข้อ 5.2)
- เงินใช้ `DECIMAL(12,2)` เวลาใช้ `DATETIME(3)` เก็บเป็น UTC (แสดงผลเป็น Asia/Bangkok)
- เก็บคอลัมน์ร่วมตามร่างเดิม: `created_date/by`, `updated_date/by`, `is_deleted`
  - `created_by` ต้องรองรับออเดอร์ที่ระบบสร้างเอง (สร้าง user "system")
- ใช้คอลัมน์ `version` กันการแก้ไขชนกัน
- เอกสารบัญชีห้ามลบ ถ้าผิดให้ยกเลิกแล้วออกใบลดหนี้

### สิ่งที่ต้องแก้จากร่างเดิมในชีต Database
1. เลิกใช้คอลัมน์แยกตามสินค้า (`tofu_quantity`, `sauce_quantity`) → `order_items` เก็บสินค้าละ 1 แถว
2. `channel`, `carrier` จาก VARCHAR → ตาราง master + FK
3. เพิ่ม `platform_order_no` + UNIQUE `(channel_id, platform_order_no)` สำหรับกันออเดอร์ซ้ำ
4. เพิ่มสถานะ: `status`, `payment_status` + ตารางประวัติสถานะ
5. แยก `order_date` กับ `ship_date` / รอบส่ง
6. แยกยอดเงิน: `subtotal`, `seller_discount`, `platform_discount`, `shipping_fee_buyer`, `total_paid`
7. "บัญชีชำระ" → `bill_type` (VAT/NOVAT) ตั้งค่าเริ่มต้นตามช่องทางแล้วแก้รายออเดอร์ได้
8. ข้อมูลใบกำกับภาษี → ตาราง `customer_tax_profiles` แทนการเขียนในหมายเหตุ

### กลุ่มตารางที่เสนอ

| กลุ่ม | ตาราง |
|---|---|
| Master | `products`, `price_tiers` (ราคาตามช่องทางและจำนวน), `channels`, `carriers`, `cancel_reasons`, `delivery_rounds`, `company_profile` |
| ลูกค้า | `customers`, `customer_addresses`, `customer_tax_profiles` |
| ออเดอร์ | `orders` (เก็บที่อยู่จัดส่งแบบคัดลอก), `order_items` (คัดลอกชื่อและราคา ณ วันที่สั่ง + `platform_item_id`, `platform_sku`), `order_status_history` |
| ชำระเงิน | `payments`, `attachments` (สลิปไม่จำกัด) |
| จัดส่ง | `shipments`, `shipment_items` (รองรับส่งไม่ครบและแยกส่งหลายที่) |
| Platform | `platform_shops` (token เข้ารหัส), `sku_mappings`, `sync_logs`, `import_batches`, `platform_raw_records` |
| Settlement | `settlements`, `settlement_lines` (1 บรรทัดต่อ 1 รายการเงิน: ประเภท, ยอด, VAT, WHT), `settlement_adjustments` |
| บัญชี | `invoices`, `invoice_items`, `credit_notes`, `document_sequences` |
| ระบบ | `users`, `roles`, `permissions`, `audit_logs`, `notifications` |
| (ถ้ามีสต็อก) | `stock_movements` |

### รับข้อมูลได้ทั้ง Upload ไฟล์ และ API (ใช้ขั้นตอนเดียวกัน)

```
[อัปโหลด Excel] ─┐
                 ├─> import_batches ─> platform_raw_records (JSONB) ─> แปลงข้อมูล ─> UPSERT orders / settlements
[Shopee API]   ──┘    (ที่มา: file/api, hash ของไฟล์)                  key = (platform, platform_order_no)
```

- กันอัปโหลดไฟล์ซ้ำด้วย hash ของไฟล์
- อ่านไฟล์โดยหาคอลัมน์จาก**ชื่อหัวคอลัมน์** ไม่ใช่จากตำแหน่ง และตรวจยอดรวมก่อนนำเข้า
- ข้อมูลที่ platform เป็นเจ้าของ (สถานะ, ยอดเงิน, ค่าธรรมเนียม): ข้อมูลจาก API ทับข้อมูลจากไฟล์
- ข้อมูลภายในบริษัท (รอบส่ง, หมายเหตุภายใน, ประเภทบิล): ไม่ถูกทับไม่ว่าจะมาทางไหน

### Shopee Open Platform v2 (ที่ต้องใช้)

| งาน | API |
|---|---|
| ดึงรายการออเดอร์ | `order.get_order_list` (ดึงได้ครั้งละไม่เกิน 15 วัน) แล้วตามด้วย `order.get_order_detail` |
| แทนไฟล์ Income | `payment.get_escrow_detail` |
| เงินเข้า-ออกกระเป๋า | `payment.get_wallet_transaction_list` |
| แจ้งเตือนเมื่อออเดอร์เปลี่ยน | Push mechanism (webhook) |
| ส่งเลขพัสดุกลับ | API กลุ่ม logistics |

ขั้นตอนเตรียม:
1. สมัคร developer ที่ open.shopee.com แล้วสร้าง app → `partner_id`, `partner_key`
2. เจ้าของร้านกดอนุญาต (authorize) ให้ app เข้าถึงร้าน
3. ระบบต้องต่ออายุ token อัตโนมัติ (access token หมดอายุประมาณ 4 ชม.)
4. ทดสอบใน sandbox ก่อน แล้วรอ Shopee อนุมัติก่อนใช้กับร้านจริง

รายละเอียด เช่น อายุ token และขีดจำกัดการเรียก ให้เช็กกับเอกสาร Shopee อีกครั้งตอนลงมือทำ

---

## 5.1 Hosting และ Tech stack ✅ (เลือกแล้ว 2026-11-18)

**Hosting: Hostinger Business/Unlimited (web hosting ที่ใช้อยู่)** ผลตรวจสอบเมื่อ 2026-11-13:
- รัน Node.js ได้ (portal.carsiamauto.com ใช้ Node 22 อยู่แล้ว) รองรับ Node 18/20/22/24
- Node app เป็น long-running process ไม่มีข้อมูลว่าหลับเมื่อไม่มีคนใช้
- Request timeout สูงสุด 120 วินาที
- Cron ตั้งตาม schedule ได้ งาน Node หยุดเมื่อเกิน 30 นาที (ยังไม่รู้ว่าตั้งถี่สุดได้กี่นาที ต้องลองตั้ง `*/5`)
- ทรัพยากรรวมทั้งบัญชี: CPU 2 cores, RAM 3 GB ใช้ร่วมกับเว็บอื่น (รวม Car-Siam) มี Node app ได้สูงสุด 5 เว็บ
- ไม่รองรับ: worker แยก process, inbound WebSocket, custom port, Docker และ Go (ถ้าต้องการต้องใช้ VPS)
- ไม่มี PostgreSQL ในตัว (มี MariaDB) แต่ต่อ Supabase หรือ MongoDB Atlas ภายนอกได้

**Stack ที่เลือก: React + Vite (frontend) + NestJS (backend) + MariaDB** ✅ 2026-11-18
- เหตุผลที่ไม่ใช้ Next.js: ทุกหน้าอยู่หลัง login ไม่ต้องใช้ SSR/SEO และ NestJS เป็น backend อยู่แล้ว ถ้าใช้ Next แบบ static export หน้าแบบ `/orders/[id]` จะใช้ไม่ได้ แต่ถ้ารัน Next เป็น server จะกิน RAM และใช้ Node app เพิ่มอีก 1 ตัว
- เหตุผลที่ไม่ใช้ shadcn/ui: ต้อง copy code แต่ละ component มาใส่เอง ใช้ยาก จึงเปลี่ยนไปใช้ Mantine ซึ่งตรงกับ prototype (AppShell, Drawer แบบ bottom sheet, notifications, dark mode)
- Deploy: **1 Node app** บน Hostinger โดย NestJS ส่งไฟล์ static ที่ Vite build ไว้ผ่าน `ServeStaticModule` (ตั้ง `exclude: ['/api/{*path}']` และให้ทุก path อื่นตอบ `index.html` เพื่อให้ refresh หน้าในแอปได้) ใช้ domain เดียวกัน ไม่มีปัญหา CORS และ build บนเครื่องตัวเองหรือ GitHub Actions ก่อน deploy เพื่อไม่ให้ RAM บน Hostinger เต็ม

| ส่วน | เลือกใช้ |
|---|---|
| Runtime | Node 22, TypeScript, pnpm workspaces |
| Frontend | React + Vite, **TanStack Router** ✅ (ใช้ `validateSearch` + zod ให้ filter/หน้า/การเรียงของตารางอยู่ใน URL แบบ type-safe), TanStack Query |
| UI | Mantine (core, dates, notifications, modals, charts) + mantine-datatable, Tabler Icons, ฟอนต์ IBM Plex Sans Thai, theme แดง/ทองตาม prototype |
| ฟอร์ม / validation | @mantine/form + zod (schema ใช้ร่วมใน `packages/shared`) |
| วันที่ | dayjs + plugin buddhistEra, timezone, utc |
| Backend | NestJS 12 (ESM) + zod ผ่าน `StandardSchemaValidationPipe` ที่มีในตัว Nest (ไม่ต้องใช้ nestjs-zod) |
| Database | MariaDB (Hostinger) + Prisma + @prisma/adapter-mariadb |
| Auth | **Better Auth** ✅ (Nest adapter) เก็บ session ในตาราง MariaDB ห้ามเก็บใน RAM เพราะ Hostinger อาจ restart process แล้วผู้ใช้หลุดทั้งหมด, cookie httpOnly, hash รหัสผ่านด้วย scrypt ของ Better Auth (ไม่ใช้ argon2 เพราะต้องลง native module ซึ่งเสี่ยงติดตั้งไม่ผ่านบน Hostinger), Nodemailer + SMTP Hostinger (ดู 5.4) |
| สิทธิ์ (RBAC) | @casl/ability + Nest Guard |
| ไฟล์ / เอกสาร | exceljs, pdf-lib (รวม/เรียง PDF label ของ platform เท่านั้น), bwip-js (barcode), thai-baht-text, browser-image-compression (สลิป) |
| เงิน | decimal.js + DECIMAL(12,2) |
| Platform API | client ที่เขียนเอง (fetch + crypto HMAC), เข้ารหัส token ด้วย AES-256-GCM |
| Log / error | pino (nestjs-pino), Sentry |
| Component dev | Storybook (ใส่ MantineProvider ใน decorator) |
| Test | **Vitest** (เปลี่ยนจาก Jest 2026-11-18: Nest 12 เป็น ESM-only และใช้ Vitest เป็นค่าเริ่มต้น, Storybook ก็ทดสอบ story ด้วย Vitest) + Playwright สำหรับ E2E |
| Lint / format | Oxlint `--type-aware` (มีกฎ no-floating-promises / no-misused-promises แล้ว ไม่ต้องใช้ ESLint), Prettier |

โครงโปรเจกต์:
```
apps/web         React + Vite + Mantine + Storybook
apps/api         NestJS + Prisma (ส่งไฟล์ build ของ web ด้วย)
packages/shared  zod schema, type, enum สถานะ order
```

**ส่วนที่ไม่เปลี่ยนจากเดิม**
- Database: **MariaDB ของ Hostinger** ✅ (เลือกแล้ว 2026-11-13 แทน Supabase เพื่อไม่เสียค่าใช้จ่ายเพิ่ม)
- งานเบื้องหลัง: Cron ของ hPanel เรียก endpoint ของ Nest ที่ป้องกันด้วย secret key + ตาราง `jobs` (ไม่พึ่ง @nestjs/schedule อย่างเดียว เพราะ process อาจถูก restart)
- Webhook: บันทึกลงตารางแล้วตอบ 200 ทันที ให้ cron รอบถัดไปประมวลผล
- หน้าคิวโรงงานแบบ realtime: ใช้ polling ทุก 15–30 วินาที (TanStack Query `refetchInterval`)
- พิมพ์ภาษาไทย: HTML + CSS `@page { size: 9in 11in }` พิมพ์จากเบราว์เซอร์ รวมถึงใบเสร็จ/ใบกำกับที่ตารางยาวหลายหน้า (ใช้ `thead { display: table-header-group }` ให้หัวตารางซ้ำทุกหน้า)
  - ไม่ใช้ pdf-lib เขียนข้อความไทยทับฟอร์ม: pdf-lib ไม่จัดตำแหน่งสระ/วรรณยุกต์ไทย (shaping) ข้อความจะเพี้ยน ถ้าต้องเขียนทับ PDF ให้เขียนเฉพาะตัวเลข/ภาษาอังกฤษ
  - ไม่ใช้ pdfmake: ตัดบรรทัดภาษาไทย (ไม่มีช่องว่างคั่นคำ) ไม่ได้ และมีปัญหาสระลอย ถ้าวันหลังต้องสร้าง PDF ฝั่ง server จริงๆ ค่อยพิจารณา Chromium บน VPS
- ไม่ใช้: Next.js, shadcn/ui, Go, MongoDB, Redis/BullMQ, WebSocket, Chromium ฝั่ง server
- ✅ ตั้งโครงโปรเจกต์แล้ว 2026-11-18 (pnpm workspaces: apps/api, apps/web, packages/shared) ดูโครงสร้างและคำสั่งที่ [../README.md](../README.md)
- เวอร์ชันตอนตั้ง: Node 22, React 19, Vite 8, NestJS 12, Prisma 7.10 (8 ยังเป็น RC), Mantine 9, Storybook 10, Vitest 4, TypeScript 6 (api/shared) และ 7 (web)

## 5.2 ข้อปรับสำหรับ MariaDB

| เรื่อง | ทำแบบนี้ | เหตุผล |
|---|---|---|
| Charset | ทั้ง database และทุกตาราง: `utf8mb4` + `utf8mb4_unicode_ci` | ภาษาไทยและ emoji (ชื่อสินค้า Lazada มี 🚫) ถ้าใช้ `utf8` แบบเก่าจะบันทึก emoji ไม่ได้ |
| Engine | InnoDB ทุกตาราง | ต้องมี transaction และ foreign key |
| JSON (raw payload, audit log) | ชนิด `JSON` (ใน MariaDB คือ `LONGTEXT` + `CHECK (JSON_VALID(...))`) | ไม่มี JSONB ใช้เก็บไว้ดูย้อนหลังได้ ถ้าต้องค้นหาฟิลด์ข้างในบ่อยให้ดึงออกมาเป็นคอลัมน์ปกติ |
| กันออเดอร์ซ้ำ (แทน partial unique index) | UNIQUE `(channel_id, platform_order_no)` ได้ตรงๆ เพราะ MariaDB ยอมให้มี NULL ซ้ำใน unique index ออเดอร์ Manual ที่ไม่มีเลข platform จึงไม่ชนกัน | ไม่ต้องใช้ partial index |
| Unique ที่ต้องไม่นับแถวที่ลบแล้ว (soft delete) | ~~generated column~~ → **ใช้ UNIQUE ธรรมดา** (ตัดสินใจ 2026-11-24): แถวที่ soft delete ยังถือ code เดิมไว้ ถ้าต้องใช้ email / username ซ้ำ ให้ service เปลี่ยนค่าตอนลบ เช่น `name~deleted~<id>` | Prisma ไม่รองรับ generated column ถ้าเพิ่มเองใน SQL migration ครั้งถัดไป Prisma จะพยายามลบทิ้ง |
| เวลา | `DATETIME(3)` เก็บเป็น UTC ไม่ใช้ `TIMESTAMP` | `TIMESTAMP` ใช้ได้ถึงปี 2038 และแปลง timezone ตาม session ทำให้สับสน |
| เลขที่เอกสาร | ตาราง `document_sequences` + `SELECT … FOR UPDATE` ใน transaction | เลขต้องรันต่อเนื่องห้ามข้ามหรือซ้ำ |
| Prisma | `provider = "mysql"` + driver adapter สำหรับ MariaDB (`@prisma/adapter-mariadb`) | Prisma รองรับ MariaDB ผ่าน provider mysql |
| Realtime | polling (ไม่มี Supabase Realtime) | |
| เก็บสลิป | เก็บไฟล์บน disk ของ Hostinger **นอกโฟลเดอร์ public** แล้วเปิดดูผ่าน route ที่ตรวจสิทธิ์ก่อน | สลิปเป็นข้อมูลส่วนตัว ห้ามเปิดดูได้จาก URL ตรงๆ |
| Backup | backup ของ Hostinger + cron รัน `mysqldump` ทุกวันแล้วส่งสำเนาไปเก็บนอก Hostinger (เช่น Google Drive หรือ R2) | ข้อมูลบัญชีห้ามหาย และไม่ควรมีสำเนาอยู่ที่เดียว |

**ต้องเช็กใน hPanel**
- [x] เวอร์ชัน MariaDB: **11.8.9** (เช็กแล้ว 2026-11-24) ใน Docker ใช้ `mariadb:11.8` ให้ตรงกัน
- [ ] 2026-12-17: `.env.production` ของ `portal.sahasa.net` ระบุ **MariaDB 10.5** ไม่ตรงกับที่เช็กไว้ ต้องเช็กบน server อีกครั้ง (`SELECT VERSION();` ใน phpMyAdmin) ทดสอบแล้วว่า migration, seed และ e2e ผ่านบน 10.5.29 ด้วย ถ้าเป็น 10.5 จริง ห้ามใช้ฟีเจอร์ที่มีแค่ใน 10.6+ (เช่น ชนิด `UUID`, `INET6`, `JSON_TABLE`) และควรเปลี่ยน Docker เป็น `mariadb:10.5` ให้ตรงกัน
- [ ] ขนาด database สูงสุดที่ได้ และพื้นที่ disk ที่เหลือ (สำหรับเก็บสลิป)
- [x] ตอนพัฒนาใช้ MariaDB ใน Docker บนเครื่อง (`docker-compose.yml`) ไม่ต่อ DB ของ Hostinger ตรง

## 5.3 Database ฉบับแรก ✅ (สร้างแล้ว 2026-11-24)

แบบเต็มทุกคอลัมน์อยู่ในชีต `Database` ของ `Documents/Project Detail.xlsx` (ไม่อยู่ใน git) และเขียนเป็นโค้ดแล้วใน `apps/api/prisma/schema.prisma` + migration `prisma/migrations/*_init` (แก้เพิ่มด้วย `*_add_better_auth_columns` 2026-11-28 ดู 5.4)

- **53 ตาราง** (52 + `rate_limits` ที่เพิ่ม 2026-11-28) 9 กลุ่ม: ผู้ใช้/สิทธิ์, ข้อมูลหลัก (ช่องทาง สินค้า ราคา ค่าส่ง ขนส่ง), ลูกค้า, ออเดอร์ + รอบส่ง, การจัดส่ง, การรับเงิน, เอกสารบัญชี, platform + import, งานเบื้องหลัง
- ไม่มีตารางสต็อกและ lot (Q24–25 ตอบว่าไม่จำเป็น)
- **หน่วย**: เต้าหู้ = ชิ้น, น้ำจิ้ม = ชุด, ค่าส่ง = ครั้ง/ออเดอร์
- **สถานะออเดอร์** (Q6): `received` → `awaiting_confirm` → `in_production` → `ready_to_ship` → `in_transit` → `delivered` (+ `cancelled`) "ส่งไม่ครบ" ไม่ใช่สถานะ ให้คำนวณจาก `shipment_items`
- **รอบส่ง** (Q7–9): 1 รอบต่อวัน `delivery_rounds.round_date` = วันส่ง (DATE วันไทย), `opens_at` = 13:00 วันก่อน, `edit_lock_at` = 10:00, `ship_at` = 12:00 เก็บเป็น UTC เช่น รอบ 24 พ.ย. → `opens_at` = `2026-11-23T06:00:00.000Z` ค่าเวลาอยู่ในตาราง `settings`
- **เวลา**: DATETIME(3) เก็บ UTC, DATE เก็บวันไทย `YYYY-MM-DD` (Prisma คืน DATE เป็นเที่ยงคืน UTC ห้ามแปลง timezone ซ้ำ) รายงานรายวันจัดกลุ่มด้วย `DATE(ordered_at + INTERVAL 7 HOUR)`
- **audit column** (`created_by`, `updated_by`, `deleted_by`) เป็นไอดีธรรมดา ไม่มี FK เพื่อไม่ให้ model User มี relation ย้อนกลับเกือบ 100 ช่อง ส่วนคนที่ทำงานสำคัญ (`confirmed_by`, `verified_by`, `voided_by` ฯลฯ) มี FK จริง
- **Seed** (`apps/api/prisma/seed.sql`): 7 ช่องทาง, 2 สินค้า, 4 กลุ่มราคา, 11 กฎราคา, 4 กฎค่าส่ง, 2 ภาค + 77 จังหวัด (กทม. ปริมณฑล ภาคใต้ = 20 จังหวัด ตาม Q3), 5 ขนส่ง, เหตุผลยกเลิก 3 ข้อ (Q39) + "อื่นๆ", 6 Role + 12 เมนู + สิทธิ์ตั้งต้น (2026-12-01: admin มีทุกสิทธิ์ Role อื่นปิดทั้งหมด), เวลาตัดรอบ, ผู้ใช้ admin 1 คนจาก `ADMIN_*` ใน `.env`
- ยังไม่ seed (ต้องใช้ข้อมูลจริง กรอกในระบบ): ร้านบน platform, บัญชีธนาคาร, ผู้ใช้ (รอทำ Better Auth)
- สมมติฐานที่ยังต้องยืนยันกับลูกค้า: A1–A8 ในชีต `Database` (เช่น ออเดอร์ช่วง 10:00–13:00 ไปรอบไหน, ค่าส่ง Lazada นอก กทม., ค่าส่ง Shopee/TikTok 150 ใครเก็บ) (สิทธิ์ของแต่ละ Role ตัดสินใจแล้วว่าปิดไว้ก่อนจนกว่าระบบจะเสร็จ แล้วค่อยกำหนดในหน้า Role และสิทธิ์)

## 5.4 Better Auth กับ schema ✅ (spike 2026-11-28)

ทดสอบ `better-auth` 1.7.28 + Prisma adapter กับ MariaDB 11.8 (Docker) ก่อนเขียนโมดูล auth จริง (ยังไม่ได้ทดสอบผ่าน NestJS)

- **ID แบบ BIGINT ใช้ได้**: ตั้ง `advanced.database.generateId: "serial"` (หรือ `false`) Better Auth คืน id เป็น string เช่น `"7"` และส่ง JSON ได้ ไม่ต้องเปลี่ยน id ของตาราง auth
- **ปิด sign-up** (`emailAndPassword.disableSignUp: true`): ปิดทั้งจากหน้าเว็บและ `auth.api.signUpEmail` ฝั่ง server ด้วย ดังนั้น Admin สร้างผู้ใช้ผ่าน service ของเราเอง (insert `users` + `auth_accounts` ด้วย `hashPassword` จาก `better-auth/crypto`) ตรงกับ SRS 60 และเติม `username`, `role_id` ได้
- **Better Auth ตรวจ schema ตอนเริ่มทำงาน** ถ้าขาดคอลัมน์จะหยุดทำงาน (`Prisma schema mismatch`) จึงเพิ่มคอลัมน์ nullable ที่ยังไม่ได้ใช้: `users.image` และใน `auth_accounts` ได้แก่ `access_token`, `refresh_token`, `id_token`, `access_token_expires_at`, `refresh_token_expires_at`, `scope` **ให้ `validateSchema` เปิดไว้** ถ้าอัปเกรดแล้ว schema ไม่ตรงจะรู้ทันที
- **rate limit**: ค่าเริ่มต้นเก็บใน RAM ใช้ไม่ได้บน Hostinger จึงเพิ่มตาราง `rate_limits` แล้วตั้ง `rateLimit.storage: "database"`
- login, reset password (token ใน `auth_verifications` ถูกลบหลังใช้) และ logout ผ่านทั้งหมด
- **ต้องตั้งเพิ่มตอนทำจริง**: session อายุ 7 วันเป็นค่าเริ่มต้น ต้องปรับตาม Q44 (SRS 1), `trustedOrigins` ใส่ `http://localhost:5173` ตอน dev, ไม่ใช้ plugin `admin` ของ Better Auth (Role ของเราอยู่ใน `roles`/`role_permissions`), ต้องปิด body parser ของ Nest ตาม adapter `@thallesp/nestjs-better-auth`
- **ห้ามอัปเกรด Prisma เป็น 8**: Better Auth ยังไม่รองรับ (Prisma ล็อกไว้ที่ 7.10.1)

**ตอนทำจริง (2026-11-30)** โมดูล `auth` ฝั่ง API และหน้า login ฝั่งเว็บเสร็จแล้ว ตัดสินใจเพิ่มดังนี้

- **เวลาหมดอายุมาจาก env ตัวเดียว** `SESSION_IDLE_MINUTES` (ค่าเริ่มต้น 240 = 4 ชั่วโมง ตาม Q44): server ต่ออายุ session ได้ไม่ถี่กว่านาทีละครั้ง (`updateAge` 60 วินาที) และส่งค่านี้ให้เว็บผ่าน `/api/me` เว็บเตือนก่อนหมดเวลา 2 นาที แล้วออกจากระบบก่อน server 1 นาที
- **เว็บ ping `/api/auth/get-session` เมื่อผู้ใช้ขยับเมาส์หรือกดปุ่ม** (ไม่เกินนาทีละครั้ง) เพราะหน้าที่ยังใช้ mock ไม่ได้เรียก API ถ้าไม่ ping, server จะตัด session ทั้งที่ผู้ใช้ยังทำงานอยู่ เมื่อทุกหน้าเรียก API จริงแล้วอาจเอาออกได้
- **สิทธิ์**: API ใช้ `@RequirePermission('<menus.code>', 'view'|'create'|'edit'|'confirm'|'cancel'|'addAfterCutoff')` อ่าน `role_permissions` จาก DB ทุก request (ไม่ cache) route ที่ไม่ใส่ decorator เปิดให้ทุกคนที่ login แล้ว เว็บซ่อนเมนูหลักตาม `can_view`
- **ปิดใช้งานผู้ใช้** ผ่าน `UsersService.setActive` ลบ session ทั้งหมดของคนนั้นทันที และ cron ลบ session ของผู้ใช้ที่ถูกปิดหรือถูกลบเผื่อแก้ใน DB ตรงๆ
- **audit_logs** action ของ auth: `auth.login`, `auth.login_failed` (เก็บอีเมลและรหัสข้อผิดพลาด ไม่เก็บรหัสผ่าน), `auth.logout`, `auth.password_reset_requested`, `auth.password_reset`, `auth.password_changed`, `user.activated`, `user.deactivated`
- log ของ pino ปิดบัง `cookie`, `authorization`, `x-cron-secret` และ `set-cookie`

**Deploy (2026-12-08)**

- Production: `https://portal.sahasa.net` (เดิม dashboard.sahasa.net ย้ายเมื่อ 2026-12-17) ใช้ Node.js app ของ Hostinger แบบ Git (branch `main`) ให้ Hostinger build เอง (`pnpm build`, entry `apps/api/server.cjs` ซึ่งโหลด `dist/main.js` ด้วย `import()` เพราะ Hostinger โหลด entry ด้วย `require()` แล้วเจอ `ERR_REQUIRE_ASYNC_MODULE` จาก top-level await จนได้ 503 (พบ 2026-12-17)) แทนแผนเดิมที่จะ build บนเครื่อง เพราะง่ายกว่าและทดสอบแล้วว่า build ได้โดยไม่ต้องต่อ DB
- `DATABASE_URL` บน Hostinger ใช้ host `127.0.0.1` ไม่ใช้ `localhost`
- **IP ของผู้ใช้หลัง proxy**: Better Auth อ่าน `X-Forwarded-For` ได้เฉพาะเมื่อมี IP เดียว ถ้ามีหลาย hop ต้องตั้ง `TRUSTED_PROXIES` ไม่อย่างนั้น rate limit นับทุกคนเป็นถังเดียว (ทดสอบแล้วทั้งสองแบบ) ต้องตรวจหลัง deploy ครั้งแรก
- migration และ seed บน server รันผ่าน SSH ด้วย `db:migrate:prod` / `db:seed:prod` ขั้นตอนเต็มอยู่ใน README หัวข้อ "Deploy บน Hostinger"

**ผู้ใช้และสิทธิ์ (2026-12-01)**

- **สิทธิ์ตั้งต้น**: ทุก Role ปิดทั้งหมด มีแค่ `admin` ที่มีทุกสิทธิ์ (seed บังคับให้ admin ครบเสมอ และหน้า Role แก้ admin ไม่ได้) ทดสอบระบบด้วย admin คนเดียวจนกว่าระบบจะเสร็จ แล้วค่อยให้สิทธิ์ Role อื่นในหน้า `/users/roles`
- **seed สร้าง admin** จาก `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` ใน `.env` เมื่อยังไม่มี (ไม่ตั้ง = ข้าม) รหัสผ่านจึงไม่อยู่ใน git
- **API ใต้เมนู `users`**: `GET/POST /api/users`, `PATCH /api/users/:id`, `POST /api/users/:id/password-reset`, `GET /api/roles`, `PUT /api/roles/:code/permissions`, `GET /api/audit-logs` เพิ่มผู้ใช้ได้ 2 แบบ: ส่งอีเมลเชิญให้ตั้งรหัสเอง (ใช้ลิงก์ reset อายุ 30 นาที) หรือ Admin กำหนดรหัสเริ่มต้น Admin เปลี่ยน Role หรือปิดบัญชีของตัวเองไม่ได้
- **ทุก route ต้องระบุสิทธิ์** `@AllowAnonymous()`, `@LoggedInOnly()` หรือ `@RequirePermission()` มี test `route-access.spec.ts` ตรวจ
- **เว็บ**: ซ่อนเมนูและปุ่มตามสิทธิ์ (`can()` ใน packages/shared) และพิมพ์ URL ของหน้าที่ไม่มีสิทธิ์จะเห็นหน้า "ไม่มีสิทธิ์" ทุกสิทธิ์ต้องมี "ดู" ก่อน
- type ของ auth, สิทธิ์ และกฎรหัสผ่านอยู่ใน `packages/shared/src/auth.ts` และ `users.ts`

---

## 6. ไฟล์ที่ยังขาด
- [ ] TikTok Shop: ไฟล์ออเดอร์ + รายงานรายรับ
- [ ] (ถ้ามี) ตัวอย่างรายงานที่เจ้าของใช้อยู่ตอนนี้
- [ ] (ถ้ามี) ตารางราคาของช่องทาง Manual

---

## 7. คำถามค้างตอบ

> ที่มา: ชีต `ต้องตอบก่อนออกแบบ` ใน `Documents/Project Detail.xlsx` + คำตอบที่เขียนไว้ใน SRS (อัปเดต 2026-11-18)
> ✅ ตอบแล้ว · 🟠 ตอบบางส่วน / ต้องถามต่อ · ⬜ ยังไม่ตอบ
>
> **ความคืบหน้า: ✅ 6 · 🟠 5 · ⬜ 30 (จาก 41 ข้อ) + คำถามใหม่ 3 ข้อ (42–44, ตอบแล้ว 1 ข้อ: 44)** — กลุ่ม 🔴 (ข้อ 1–23) ยังไม่มีข้อที่ตอบครบ ตอบบางส่วน 4 ข้อ (1, 8, 10, 22)

### 🔴 ต้องตอบก่อนออกแบบ

**สินค้าและราคา**
1. 🟠 ตอนนี้มีสินค้าแค่ 2 ตัวใช่ไหม ในอนาคตจะมีสินค้าใหม่ไหม
   → **มี 2 รายการ อนาคตอาจเพิ่ม แต่ละ platform มีราคาต่างกัน และมีค่าขนส่งของแต่ละ platform**
   → ยังต้องการ: ตารางราคาจริงของแต่ละช่องทาง (ราคาต่อแพ็ค, ราคาตามจำนวน, ค่าส่ง)
2. ⬜ ช่องทาง Line, Facebook, หน้าร้าน และโทร คิดราคาอย่างไร มีตารางราคาตามจำนวนแบบ Shopee หรือตกลงราคากันเป็นรายลูกค้า
3. ⬜ ยอดใน AppSheet ที่เป็น "ราคาสินค้า + 50 บาท" คือ 50 บาทนี้คืออะไร
4. ⬜ ค่าส่งของช่องทาง Manual คิดอย่างไร เป็นราคาเหมา คิดตามจำนวนแพ็ค หรือคิดตามพื้นที่
5. ⬜ ลูกค้าบางรายได้ราคาพิเศษ (ขายส่ง) ไหม

**ขั้นตอนของออเดอร์**
6. ⬜ สถานะออเดอร์จริงมีอะไรบ้าง เรียงตามลำดับ ใครเป็นคนเปลี่ยนสถานะแต่ละขั้น (SRS 9 มีร่างแล้ว: รอตรวจสอบ → ยืนยันแล้ว → โรงงานรับแล้ว → จัดส่งแล้ว → จัดส่งสำเร็จ / ยกเลิก)
7. ⬜ วันที่ใน AppSheet เป็น "วันส่ง" ใช่ไหม (คำตอบข้อ 8 ตอบเรื่องตัดรอบแล้ว แต่ยังไม่ได้ยืนยันความหมายของวันที่ใน AppSheet)
8. 🟠 มีรอบส่งวันละกี่รอบ และมีวันที่ไม่ส่งไหม
   → **ตัดรอบเที่ยงทุกวัน เช่น สั่งวันจันทร์ตั้งแต่บ่ายโมงถึง 10 โมงของวันอังคาร ส่งรอบเที่ยงวันอังคาร**
   → ต้องถามต่อ: (ก) ออเดอร์ที่เข้ามาช่วง **10:00–13:00** อยู่รอบไหน (ข) มีวันที่ไม่ส่งไหม เช่น วันอาทิตย์หรือวันหยุด
9. ⬜ เงื่อนไข "แก้ไขได้ 20 ชั่วโมงหลัง cut-off" หมายถึงอะไรกันแน่
10. 🟠 ส่งไม่ครบ ทำอย่างไรต่อ
    → **SRS 26: แอดมินส่งไปใหม่ และเพิ่มเลข tracking เข้าไปที่ order เดิม (1 order มีได้หลายเลข tracking)**
    → ต้องถามต่อ: มีกรณีคืนเงินส่วนที่ขาดด้วยไหม (หมายเหตุใน SRS 26 ยังเขียนว่ารอยืนยัน)
11. ⬜ 1 ออเดอร์ส่งหลายที่อยู่ได้ไหม
12. ⬜ เคลมสินค้าทำอย่างไร ส่งของใหม่เป็นออเดอร์ใหม่ หรือรวมไปในออเดอร์ถัดไป และต้องเก็บสถิติเคลมไหม

**การชำระเงิน**
13. ⬜ ช่องทาง Manual รับเงินทางไหนบ้าง มีบัญชีธนาคารกี่บัญชี บัญชี VAT กับ NOVAT แยกกันไหม
14. ⬜ มีเก็บเงินปลายทาง (COD) หรือเครดิตเทอมกับลูกค้าบริษัทไหม
15. ⬜ ลูกค้าโอนเงินรวมหลายออเดอร์ หรือโอนเกินหรือขาด เกิดบ่อยไหม

**บัญชีและภาษี**
16. ⬜ รับรู้รายได้ตอนไหน: ตอนยืนยันออเดอร์ ตอนส่ง หรือตอนได้เงิน (SRS 29 ยังเขียนว่า "ตอนยืนยัน Order" แต่รอยืนยัน)
17. ⬜ ออเดอร์ VAT ทุกรายการต้องออกใบกำกับภาษีหรือเปล่า ออกเต็มรูปเฉพาะคนที่ขอ ส่วนที่เหลือออกแบบย่อ ใช่ไหม
18. ⬜ ราคาขายรวม VAT แล้ว หรือต้องบวก VAT 7% เพิ่ม
19. ⬜ ออเดอร์จาก Marketplace (NOVAT) ต้องออกเอกสารอะไรไหม
20. ⬜ เลขที่เอกสาร (ใบกำกับภาษี, ใบเสร็จ, ใบลดหนี้) มีรูปแบบอย่างไร รันใหม่ทุกเดือนหรือทุกปี
21. ⬜ ใช้โปรแกรมบัญชีตัวไหน ต้องส่งออกข้อมูลไปโปรแกรมนั้นไหม

**ผู้ใช้และสิทธิ์**
22. 🟠 มีผู้ใช้กี่คน แต่ละ Role ทำอะไรได้
    → **SRS 61: สร้าง Role เองได้ แต่ละ Role กำหนดสิทธิ์ (ดู / สร้าง / แก้ไข / ยืนยัน / ยกเลิก / เพิ่มหลังตัดรอบ) และเลือกเมนูได้** Role เริ่มต้น: Admin, Sales, หัวหน้า, โรงงาน, บัญชี, Owner
    → ต้องถามต่อ: จำนวนผู้ใช้ และสิทธิ์เริ่มต้นของแต่ละ Role (เช่น ใครแก้ราคาได้ ใครเห็นยอดเงินได้)
23. ⬜ โรงงานมีกี่แห่ง

### 🟡 ตอบทีหลังได้

**สต็อกและการผลิต**
24. ⬜ ต้องติดตามสต็อกไหม "รายการเคลื่อนไหว" ใน SRS หมายถึงอะไร
    → เบาะแส: SRS 25 เขียนว่าสถานะการจัดส่ง "นำไปแสดงใน รายการเคลื่อนไหว" อาจหมายถึง timeline ของ Order ไม่ใช่สต็อก
    → แต่ prototype ออกแบบโมดูลนี้เป็นสต็อก (สต็อกคงเหลือ, รับเข้า/ปรับยอด, ประวัติการเคลื่อนไหว) **สองแหล่งยังขัดกัน ต้องให้ Owner ตัดสิน**
25. ⬜ สินค้ามีวันหมดอายุหรือ lot การผลิตที่ต้องเก็บไหม

**ขนส่ง**
26. ✅ "Inter" คือ Inter Express ใช่ไหม → **ใช่ ขนส่งที่ใช้อยู่ตอนนี้คือ Inter Express (หาดใหญ่), Nim Express (กทม.), Fuze Express (กทม.), ส่งจากหน้าร้าน, รถตู้/รถทัวร์**
27. ⬜ ค่าส่งที่บริษัทจ่ายให้ขนส่งจริง ต้องเก็บไว้คิดกำไรต่อออเดอร์ไหม
28. ✅ ขนส่งแต่ละเจ้ามี API ไหม → **มี API ทุกเจ้า และต้องคีย์เองได้ด้วย**

**ลูกค้า**
29. ✅ ต้องเก็บข้อมูลลูกค้า Marketplace ด้วยไหม → **เก็บลูกค้าทุกช่องทาง**
30. ✅ ลูกค้า 1 คนมีหลายเบอร์หรือหลายข้อมูลใบกำกับได้ไหม → **ได้**

**ข้อมูลเก่าและการเชื่อมต่อ**
31. 🟠 ต้องย้ายข้อมูลเก่าจาก AppSheet ไหม → **ย้ายหรือนำเข้าได้** → ต้องถามต่อ: ย้อนหลังกี่เดือน
32. ⬜ จะใช้เลขออเดอร์รูปแบบ `SHSC26L000011634` ต่อไหม ตัวอักษร H/K/L/M หมายถึงอะไร
33. ✅ TikTok Shop จะเชื่อม API ไหม → **จะเชื่อม แต่ตอนนี้ยังไม่มีข้อมูล ต้องออกแบบให้รองรับไว้ก่อน**
34. ⬜ Shopee, Lazada และ TikTok มีกี่ร้าน

**รายงาน**
35. ⬜ รายงานที่เจ้าของใช้ทุกวันหรือทุกเดือนตอนนี้มีอะไรบ้าง

**ย้ายมาจาก Requirements-Analysis.md (เรื่องในเอกสาร FR/SRS)**
36. ⬜ ออเดอร์ล่วงหน้า (FR13): จะพักไว้ก่อนยืนยัน หรือยืนยันแล้วรอพิมพ์ใบปะหน้าเมื่อถึงรอบ
37. ⬜ ดึงออเดอร์จาก platform แบบ Webhook หรือ Pull และดึงบ่อยแค่ไหน
38. ⬜ Template Excel สำหรับอัปโหลดออเดอร์ (FR2) ต้องมีคอลัมน์อะไรบ้าง
39. ⬜ รายการเหตุผลการยกเลิกมีอะไรบ้าง
40. ✅ ช่องทาง Facebook ต้องแสดงใน Dashboard ไหม → **SRS 3 เพิ่ม Facebook แล้ว**
41. ⬜ Role "หัวหน้า" (FR12) และ "เฉิน" (FR26) คือ Role ไหนในระบบ (SRS 61 มี "หัวหน้า" เป็น Role แล้ว แต่ "เฉิน" ยังไม่ชัด)

### คำถามใหม่จาก SRS ฉบับอัปเดต
42. ⬜ Order จาก Line / Facebook / หน้าร้าน / โทร ต้องมีเลขอ้างอิง (Order Ref) ไหม ถ้าไม่มี จะตรวจ Order ซ้ำตอนอัปโหลดด้วยอะไร (SRS 19)
43. ⬜ Re-sync อัตโนมัติ 3 ครั้ง ช่วงห่างคือ 10 / 20 / 30 นาทีใช่ไหม และถ้ากดเองครบ 2 ครั้งแล้วยังไม่สำเร็จ ทำอย่างไรต่อ (SRS 47)
44. ✅ Session timeout กี่นาที (SRS 1)
   → **4 ชั่วโมง** (ตัดสินใจ 2026-12-01) ตั้งที่ `SESSION_IDLE_MINUTES=240`

## 8. ขั้นตอนถัดไป
1. ได้คำตอบจากหัวข้อ 7 (อย่างน้อยกลุ่ม 🔴) และไฟล์ TikTok
2. ~~เขียนแบบ database ฉบับเต็ม~~ ✅ 2026-11-24 (ดู 5.3) เหลือ ER diagram
3. ออกแบบ Order Status Flow และ Role–Permission Matrix
4. วางแผนย้ายข้อมูลจาก AppSheet (ถ้าต้องย้าย)
