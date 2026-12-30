const baseUrl = "http://localhost:3000";
(async function () {
  const loginRes = await fetch(baseUrl + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "ali00ali@gmail.com", password: "111111" }) });
  const setCookie = loginRes.headers.getSetCookie ? loginRes.headers.getSetCookie() : [loginRes.headers.get("set-cookie")];
  const cookies = setCookie.filter(Boolean).map(function (c) { return c.split(";")[0]; }).join("; ");
  const res = await fetch(baseUrl + "/api/company-bank-accounts", { headers: { "Cookie": cookies } });
  const data = await res.json();
  const accounts = (data.accounts || []);
  console.log("=== Bank Accounts (" + accounts.length + ") ===");
  accounts.forEach(function (a) { console.log("  [" + a.currency + "] " + a.bankName + " | " + a.accountHolder + " | IBAN: " + (a.iban || "").slice(0, 12) + "... | default=" + a.isDefault); });
  const kwd = accounts.filter(function (a) { return a.currency === "KWD"; });
  console.log("");
  console.log("KWD accounts: " + kwd.length);
  console.log(kwd.length > 0 ? "READY: D2 can proceed" : "MISSING: create KWD account first");
})();
