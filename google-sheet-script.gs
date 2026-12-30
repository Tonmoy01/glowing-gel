function doPost(e) {
  var p = e.parameter;
  var safe = function (v) { return "'" + String(v || "").slice(0, 500); };
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]
    .appendRow([new Date(), safe(p.name), safe(p.phone), safe(p.address), 890]);
  return ContentService.createTextOutput(JSON.stringify({ok: true}))
    .setMimeType(ContentService.MimeType.JSON);
}
