var TOKEN = "CHANGE-ME-write-a-long-secret-here";
// ^ السطر الأول: غيّري النص بين علامتي التنصيص إلى رمز سري طويل من اختيارك (حروف إنجليزية وأرقام).
// لا تحذفي هذا السطر ولا علامتي التنصيص. وانسخي نفس الرمز في إعدادات التطبيق.

function tokenOk(t) {
  var real = String(TOKEN).trim();
  if (!real || real === "CHANGE-ME-write-a-long-secret-here") return false;
  return String(t).trim() === real;
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function sheet(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var p = JSON.parse(e.postData.contents);
    if (!tokenOk(p.token)) return out({ ok: false, e: "token" });
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var rep = p.report || {};
    Object.keys(rep).forEach(function (name) {
      var rows = rep[name], w = 1;
      rows.forEach(function (r) { if (r.length > w) w = r.length; });
      rows = rows.map(function (r) { while (r.length < w) r.push(""); return r; });
      var sh = sheet(ss, name);
      sh.clearContents();
      sh.getRange(1, 1, rows.length, w).setValues(rows);
      sh.setRightToLeft(true);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, w).setFontWeight("bold");
    });
    var raw = String(p.backup || ""), CH = 40000, chunks = [];
    for (var i = 0; i < raw.length; i += CH) chunks.push([raw.substr(i, CH)]);
    var b = sheet(ss, "_BACKUP");
    b.clearContents();
    if (chunks.length) b.getRange(1, 1, chunks.length, 1).setValues(chunks);
    PropertiesService.getScriptProperties().setProperty("meta", JSON.stringify({ len: raw.length, ts: new Date().toISOString() }));
    return out({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  var q = e.parameter || {};
  if (!tokenOk(q.token)) return out({ ok: false, e: "token" });
  if (q.action === "meta") {
    var m = PropertiesService.getScriptProperties().getProperty("meta");
    var o = m ? JSON.parse(m) : { len: 0 };
    o.ok = true;
    return out(o);
  }
  if (q.action === "get") {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("_BACKUP");
    var s = "";
    if (sh && sh.getLastRow() > 0) {
      s = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(function (r) { return r[0]; }).join("");
    }
    return out({ ok: true, data: s ? JSON.parse(s) : null });
  }
  return out({ ok: true, ping: 1 });
}
