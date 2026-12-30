const baseUrl = "http://localhost:3000";
async function login(email, password) {
  const r = await fetch(baseUrl + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  if (r.status !== 200) throw new Error("login " + email + " failed: " + r.status);
  return (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get("set-cookie")]).filter(Boolean).map(function (c) { return c.split(";")[0]; }).join("; ");
}
async function fetchNotifs(cookies) {
  const r = await fetch(baseUrl + "/api/notifications?limit=200", { headers: { Cookie: cookies } });
  return await r.json();
}
function auditUser(label, data) {
  const notifs = data.notifications || [];
  console.log("=== " + label + " ===");
  console.log("  Total: " + notifs.length + " | Unread: " + (data.unreadCount || 0) + " | hasMore: " + (data.hasMore || false));
  console.log("  By category: " + JSON.stringify(data.countsByCategory || {}));
  const byType = {};
  const byCategory = {};
  notifs.forEach(function (n) { byType[n.type] = (byType[n.type] || 0) + 1; byCategory[n.category] = (byCategory[n.category] || 0) + 1; });
  console.log("  By type:     " + JSON.stringify(byType));
  console.log("  By category: " + JSON.stringify(byCategory));
  console.log("  Sample (first 5):");
  notifs.slice(0, 5).forEach(function (n) {
    console.log("    [" + n.category + "/" + n.type + "] " + n.title);
    console.log("       desc: " + (n.description || "(empty)"));
    console.log("       id:   " + n.id);
    console.log("       href: " + n.href);
    console.log("       read: " + n.read + " | createdAt: " + (n.createdAt || ""));
  });
  console.log("");
}
(async function () {
  console.log("[MANAGER]");
  const mcookies = await login("admmn@gmail.com", "111111");
  const mdata = await fetchNotifs(mcookies);
  auditUser("MANAGER (admmn@gmail.com)", mdata);
  console.log("[INVESTOR ali00ali]");
  const icookies = await login("ali00ali@gmail.com", "111111");
  const idata = await fetchNotifs(icookies);
  auditUser("INVESTOR (ali00ali@gmail.com)", idata);
  console.log("[CROSS-REFERENCE]");
  const mTypes = {};
  (mdata.notifications || []).forEach(function (n) { mTypes[n.type] = (mTypes[n.type] || 0) + 1; });
  console.log("  Manager notification types present:");
  Object.keys(mTypes).forEach(function (t) { console.log("    " + t + ": " + mTypes[t]); });
  console.log("");
  console.log("  EXPECTED manager types: request, signup, kyc, message, weekly-reminder");
  console.log("  EXPECTED investor types: status, profit, kyc, document, message");
  console.log("");
  const missingM = ["request", "signup", "kyc", "message"].filter(function (t) { return !mTypes[t]; });
  console.log("  Manager types NOT exercised: " + (missingM.length ? missingM.join(", ") : "none - all present"));
  const iTypes = {};
  (idata.notifications || []).forEach(function (n) { iTypes[n.type] = (iTypes[n.type] || 0) + 1; });
  console.log("  Investor notification types present:");
  Object.keys(iTypes).forEach(function (t) { console.log("    " + t + ": " + iTypes[t]); });
  const missingI = ["status", "profit", "kyc", "document", "message"].filter(function (t) { return !iTypes[t]; });
  console.log("  Investor types NOT exercised: " + (missingI.length ? missingI.join(", ") : "none - all present"));
  console.log("");
  console.log("[DB CROSS-CHECK]");
  const investorReqRes = await fetch(baseUrl + "/api/requests", { headers: { Cookie: icookies } });
  const investorReqs = await investorReqRes.json();
  const byStatus = {};
  (investorReqs.requests || []).forEach(function (r) { byStatus[r.status] = (byStatus[r.status] || 0) + 1; });
  console.log("  Investor requests by status: " + JSON.stringify(byStatus));
  const nonPending = (investorReqs.requests || []).filter(function (r) { return r.status !== "pending"; }).length;
  const statusNotifs = (idata.notifications || []).filter(function (n) { return n.type === "status"; }).length;
  console.log("  Requests NOT pending: " + nonPending + " | Status notifications: " + statusNotifs);
  console.log("  " + (nonPending === statusNotifs ? "MATCH - derived correctly" : "MISMATCH - investigate"));
})().catch(function (e) { console.error("FATAL:", e.message); process.exit(1); });
