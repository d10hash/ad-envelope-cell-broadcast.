function download(content, filename, type) {
  if (window.AndroidBridge?.shareText) {
    window.AndroidBridge.shareText(filename, content, type.split(";")[0]);
    return;
  }
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportJSON(data) {
  download(JSON.stringify({ schema: "AD-ENVELOPE-EXPORT/1", exportedAt: new Date().toISOString(), data }, null, 2),
    "ad-envelope-export.json", "application/json;charset=utf-8");
}

export function campaignsToCSV(campaigns) {
  const columns = ["id","title","status","createdAt","updatedAt","latitude","longitude","radiusKm","message"];
  const escape = value => {
    let text = String(value ?? "");
    if (typeof value === "string" && /^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const rows = [columns.join(","), ...campaigns.map(item => columns.map(key => escape(item[key])).join(","))];
  return "\uFEFF" + rows.join("\r\n");
}

export function exportCSV(campaigns) {
  download(campaignsToCSV(campaigns), "ad-envelope-campaigns.csv", "text/csv;charset=utf-8");
}
