const fs = require("fs");
function findValidKWIBAN(bankCode, accountDigits) {
  const rearranged = bankCode + accountDigits + "KW00";
  let expanded = "";
  for (const ch of rearranged) {
    if (ch >= "A" && ch <= "Z") expanded += String(ch.charCodeAt(0) - 55);
    else expanded += ch;
  }
  let r = 0;
  for (const d of expanded) r = (r * 10 + Number(d)) % 97;
  const check = String(98 - r).padStart(2, "0");
  return "KW" + check + bankCode + accountDigits;
}
const baseUrl = "http://localhost:3000";
(async function () {
  console.log("[1] Login as manager admmn@gmail.com");
  const loginRes = await fetch(baseUrl + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "admmn@gmail.com", password: "111111" }) });
  if (loginRes.status !== 200) { console.error("FAIL login: " + loginRes.status + " " + await loginRes.text()); process.exit(1); }
  const cookies = (loginRes.headers.getSetCookie ? loginRes.headers.getSetCookie() : [loginRes.headers.get("set-cookie")]).filter(Boolean).map(function (c) { return c.split(";")[0]; }).join("; ");
  console.log("  OK");
  console.log("[2] Check existing KWD");
  const checkRes = await fetch(baseUrl + "/api/company-bank-accounts", { headers: { "Cookie": cookies } });
  const checkData = await checkRes.json();
  const existing = (checkData.accounts || []).find(function (a) { return a.currency === "KWD"; });
  if (existing) { console.log("  Already exists: " + existing.id); console.log("  IBAN: " + existing.iban); return; }
  console.log("  None found - creating");
  const iban = findValidKWIBAN("CBKU", "0000000000000000000000");
  console.log("[3] Computed valid KW IBAN: " + iban);
  const payload = { bankName: "Kuwait Finance House", accountHolder: "InvestorDesk Test", iban: iban, swiftCode: "KFHOKWKW", currency: "KWD", isDefault: false };
  console.log("[4] POST /api/company-bank-accounts ...");
  const createRes = await fetch(baseUrl + "/api/company-bank-accounts", { method: "POST", headers: { "Content-Type": "application/json", "Cookie": cookies }, body: JSON.stringify(payload) });
  const createBody = await createRes.json();
  console.log("  Status: " + createRes.status);
  if (createRes.status !== 200 || !createBody.ok) { console.error("FAIL:"); console.error(JSON.stringify(createBody, null, 2)); process.exit(1); }
  console.log("  Account ID: " + createBody.account.id);
  console.log("  IBAN: " + createBody.account.iban);
  console.log("  Currency: " + createBody.account.currency);
  console.log("[5] Verify via GET");
  const verifyRes = await fetch(baseUrl + "/api/company-bank-accounts", { headers: { "Cookie": cookies } });
  const verifyData = await verifyRes.json();
  const kwd = (verifyData.accounts || []).filter(function (a) { return a.currency === "KWD"; });
  console.log("  KWD accounts now: " + kwd.length);
  console.log("");
  console.log(kwd.length > 0 ? "=== D2 SETUP PASS ===" : "=== D2 SETUP FAIL ===");
  process.exit(kwd.length > 0 ? 0 : 1);
})();
