// เรียก Server ที่บางคำขอค้างไม่ตอบ: ยังไม่ได้คำตอบก็เริ่มคำขอใหม่คู่ขนาน ใครตอบก่อนใช้อันนั้นแล้วยกเลิกที่เหลือ
// starts = เวลา (ms) ที่เริ่มแต่ละคำขอ, limit = รอรวมนานสุด

/** @param {(signal: AbortSignal) => Promise<any>} send */
export function hedge(send, { starts = [0, 7000, 16000, 30000], limit = 60000 } = {}) {
    return new Promise((resolve, reject) => {
        const controller = new AbortController();
        const timers = [];
        const finish = (done, value) => {
            timers.forEach(clearTimeout);
            done(value);
            controller.abort();
        };
        // Server ตอบว่าผิดพลาด = คำตอบจริง ไม่ต้องรอคำขออื่น
        const run = () => send(controller.signal).then((x) => finish(resolve, x), (err) => finish(reject, err));
        for (const at of starts) {
            if (at) timers.push(setTimeout(run, at));
            else run();
        }
        timers.push(setTimeout(() => finish(reject, Object.assign(new Error('Server ไม่ตอบ'), { timeout: true })), limit));
    });
}
