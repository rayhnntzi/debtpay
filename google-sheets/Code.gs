/**
 * DebtPay Google Spreadsheet Backend (Google Apps Script)
 *
 * Cara Setup (2 menit, 100% gratis):
 * 1. Buka Google Sheets baru (https://sheets.new), beri nama "DebtPay Database".
 * 2. Klik menu: Extensions -> Apps Script.
 * 3. Hapus semua kode lama, paste seluruh kode ini, lalu simpan (Ctrl+S).
 * 4. (Opsional) Ganti API_SECRET di bawah dengan kode rahasia Anda sendiri.
 * 5. Klik Deploy -> New deployment -> Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Klik Deploy -> Copy Web App URL.
 * 7. Masukkan URL tersebut ke Vercel / .env.local sebagai GOOGLE_SHEETS_WEBAPP_URL
 *    dan secret sebagai GOOGLE_SHEETS_API_SECRET.
 */

const API_SECRET = ""; // Opsional: isi string acak & samakan dengan GOOGLE_SHEETS_API_SECRET di Vercel

function ensureSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const defs = {
    People: ["id", "full_name", "phone", "is_active", "created_at"],
    Debts: ["id", "profile_id", "description", "original_amount", "due_date", "created_at"],
    Payments: [
      "id",
      "debt_id",
      "transaction_code",
      "amount",
      "proof_url",
      "proof_type",
      "ocr_result",
      "source_method",
      "shared_note",
      "status",
      "rejection_note",
      "idempotency_key",
      "created_at",
      "verified_at",
      "verified_by",
    ],
    PaymentLogs: ["id", "payment_id", "admin_id", "action", "notes", "created_at"],
    Settings: [
      "id",
      "qris_image_url",
      "merchant_name",
      "nmid",
      "payment_instructions",
      "currency_code",
      "updated_at",
    ],
  };

  Object.keys(defs).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(defs[name]);
      if (name === "Settings") {
        sh.appendRow([
          "default",
          "/qris-default.jpg",
          "RAYHAN ATHIYYA ALFARIZI, AHLI CHIROPRACTIC",
          "ID1025455994695",
          "1. Buka m-Banking / e-Wallet.\n2. Scan QRIS di atas.\n3. Masukkan nominal manual.\n4. Konfirmasi & kirim bukti.",
          "IDR",
          new Date().toISOString(),
        ]);
      }
    }
  });
  return ss;
}

function sheetToObjects(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => {
      let v = row[i];
      if (h === "is_active") v = v === true || String(v).toLowerCase() === "true";
      else if (h === "original_amount" || h === "amount") v = Number(v) || 0;
      else if (h === "ocr_result") {
        try {
          v = v ? JSON.parse(v) : null;
        } catch (e) {
          v = null;
        }
      } else if (v === "") v = null;
      obj[h] = v;
    });
    return obj;
  });
}

function jsonOut(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function checkSecret(provided) {
  if (!API_SECRET) return true;
  return String(provided || "") === API_SECRET;
}

function doGet(e) {
  if (!checkSecret(e.parameter.secret)) return jsonOut({ error: "Unauthorized" });
  const ss = ensureSheets();
  const settingsRows = sheetToObjects(ss.getSheetByName("Settings"));
  return jsonOut({
    profiles: sheetToObjects(ss.getSheetByName("People")),
    debts: sheetToObjects(ss.getSheetByName("Debts")),
    payments: sheetToObjects(ss.getSheetByName("Payments")),
    payment_logs: sheetToObjects(ss.getSheetByName("PaymentLogs")),
    settings: settingsRows[0] || null,
  });
}

function updateRowById(sheet, id, updates) {
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][0]) === String(id)) {
      headers.forEach((h, c) => {
        if (updates[h] !== undefined) {
          const val = h === "ocr_result" && updates[h] ? JSON.stringify(updates[h]) : updates[h];
          sheet.getRange(r + 1, c + 1).setValue(val === null ? "" : val);
        }
      });
      return sheetToObjects(sheet).find((item) => String(item.id) === String(id)) || null;
    }
  }
  return null;
}

function deleteRowById(sheet, id) {
  const values = sheet.getDataRange().getValues();
  for (let r = values.length - 1; r >= 1; r--) {
    if (String(values[r][0]) === String(id)) {
      sheet.deleteRow(r + 1);
    }
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    if (!checkSecret(body.secret)) return jsonOut({ error: "Unauthorized" });
    const ss = ensureSheets();
    const action = body.action;

    if (action === "create_profile") {
      const p = body.profile;
      ss.getSheetByName("People").appendRow([p.id, p.full_name, p.phone || "", p.is_active, p.created_at]);
      return jsonOut({ ok: true, profile: p });
    }
    if (action === "update_profile") {
      const updated = updateRowById(ss.getSheetByName("People"), body.id, body.updates || {});
      return jsonOut({ ok: true, profile: updated });
    }
    if (action === "delete_profile") {
      deleteRowById(ss.getSheetByName("People"), body.id);
      return jsonOut({ ok: true });
    }
    if (action === "create_debt") {
      const d = body.debt;
      ss.getSheetByName("Debts").appendRow([d.id, d.profile_id, d.description, d.original_amount, d.due_date || "", d.created_at]);
      return jsonOut({ ok: true, debt: d });
    }
    if (action === "update_debt") {
      const updated = updateRowById(ss.getSheetByName("Debts"), body.id, body.updates || {});
      return jsonOut({ ok: true, debt: updated });
    }
    if (action === "delete_debt") {
      deleteRowById(ss.getSheetByName("Debts"), body.id);
      return jsonOut({ ok: true });
    }
    if (action === "submit_payment") {
      const p = body.payment;
      const l = body.log;
      ss.getSheetByName("Payments").appendRow([
        p.id, p.debt_id, p.transaction_code, p.amount, p.proof_url, p.proof_type,
        p.ocr_result ? JSON.stringify(p.ocr_result) : "", p.source_method, p.shared_note || "",
        p.status, p.rejection_note || "", p.idempotency_key || "", p.created_at, "", "",
      ]);
      if (l) {
        ss.getSheetByName("PaymentLogs").appendRow([l.id, l.payment_id, "", l.action, l.notes || "", l.created_at]);
      }
      return jsonOut({ ok: true, payment: p });
    }
    if (action === "approve_payment" || action === "reject_payment") {
      const p = body.payment;
      const l = body.log;
      updateRowById(ss.getSheetByName("Payments"), p.id, p);
      if (l) {
        ss.getSheetByName("PaymentLogs").appendRow([l.id, l.payment_id, l.admin_id || "", l.action, l.notes || "", l.created_at]);
      }
      return jsonOut({ ok: true, payment: p });
    }
    if (action === "update_settings") {
      const s = body.settings;
      const sh = ss.getSheetByName("Settings");
      if (sh.getLastRow() <= 1) {
        sh.appendRow([s.id, s.qris_image_url, s.merchant_name, s.nmid || "", s.payment_instructions, s.currency_code, s.updated_at]);
      } else {
        sh.getRange(2, 1, 1, 7).setValues([[s.id, s.qris_image_url, s.merchant_name, s.nmid || "", s.payment_instructions, s.currency_code, s.updated_at]]);
      }
      return jsonOut({ ok: true, settings: s });
    }
    return jsonOut({ error: "Unknown action" });
  } finally {
    lock.releaseLock();
  }
}
