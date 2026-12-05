// ===== ล้างรายงานเก่าในเครื่อง =====
// เครื่องเป็นแค่ที่พัก เกินกำหนดลบทิ้งเลย ไม่เทียบกับชีต
// (บางคนล้างชีตหลังใช้เสร็จ ถ้าส่งของในเครื่องกลับขึ้นไปจะกลายเป็นกู้ของที่ตั้งใจล้าง)

export const KEEP_DAYS = 4; // วันนี้ + ย้อนหลัง 3 วัน

/** วันแรกที่ยังเก็บไว้ (yyyy-mm-dd เวลาไทย) */
export function firstKept(days, now = Date.now()) {
    return new Date(now + 7 * 3600000 - (days - 1) * 86400000).toISOString().slice(0, 10);
}

/** ลบรายงานและร่างสรุปที่ลงวันที่ก่อนช่วงที่เก็บ ข้อมูลอื่นในเครื่องไม่แตะ */
export function pruneReports(storage, days = KEEP_DAYS, now = Date.now()) {
    const limit = firstKept(days, now);
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
    for (const key of keys) {
        const date = /^bbs-(?:report|summary):.*?(\d{4}-\d{2}-\d{2})_(?:day|night)$/.exec(key)?.[1];
        if (date && date < limit) storage.removeItem(key);
    }
}
