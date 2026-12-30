/**
 * English equivalents for the assistant's fixed knowledge-base replies.
 * Keyed by the primary Arabic pattern (patterns[0]) of each knowledge-base entry.
 * Arabic source responses remain in AIChatWidget so Arabic matching is preserved.
 *
 * Brand: Sorouh (Latin) — all references to "InvestorDesk" have been replaced.
 */

export const assistantResponsesEnglish: Record<string, string> = {
  // ── Operations ───────────────────────────────────────────
  "كيف أسحب":
    "To request a withdrawal:\n1. Open **My Requests**.\n2. Select **New Request**.\n3. Choose **Withdrawal** and enter the amount.\n4. Enter the bank details and IBAN.\n5. Select **Submit Request**.\nThe support team will review your request. You will receive a notification when it is approved or processed.",

  "كيف أودع":
    "To request a deposit:\n1. Open **My Requests**.\n2. Select **New Request**.\n3. Choose **Deposit** and enter the amount.\n4. Select **Submit Request**.\nThe support team will review the deposit and add it to your portfolio after the required processing.",

  "كم يستغرق":
    "Processing time depends on the review, execution, and current status of the request. I cannot guarantee a processing duration or completion time. Check the status and updates on the **Requests** page. If you need clarification, send the request number to Support.",

  "إلغاء طلب":
    "To cancel a pending request:\n1. Open **My Requests**.\n2. Find the request marked **Pending** (yellow).\n3. Select **Cancel Request**.\n\nNote: Requests that have already been approved or executed cannot be cancelled.",

  "رفض":
    "If your request was rejected, you can review the reason:\n1. Open **My Requests**.\n2. Find the rejected request (red).\n3. Look for the red box showing the **Rejection Reason** and date.\nIf the reason is unclear, contact the support team through **Messages**.",

  "أرباح":
    "Your profit details are available on **My Portfolio** and the **Dashboard**:\n- **Accumulated profits:** the total amount credited to you.\n- **Return on Investment (ROI):** profits as a percentage of capital.\n- **Total balance:** capital + profits − withdrawals.\n\nYou can download a PDF statement from **My Portfolio**.",

  "رأس المال":
    "Here is the difference:\n- **Capital:** the original amount you deposited, managed by the support team.\n- **Balance:** capital + accumulated profits − withdrawn funds.\n- **Profits:** amounts credited by the support team as investment returns.",

  "محفظتي":
    "The **My Portfolio** page shows:\n- Current capital.\n- Total accumulated profits.\n- Return on Investment (ROI).\n- Monthly profit analysis.\n- A complete history of credited profits.\nYou can also download a **PDF Statement** from this page.",

  "كشف":
    "To download your account statement:\n1. Open **My Portfolio**.\n2. Select **PDF Statement** at the top of the page.\n3. On the new page, select **Print / Save PDF**.\n4. Choose **Save as PDF** in the print dialog.",

  // ── KYC & Security ───────────────────────────────────────
  "KYC":
    "Identity verification (KYC) helps protect your account:\n1. Open **Profile**.\n2. In **Identity Verification**, select **Upload Document**.\n3. Choose an image of your national ID or passport.\n4. The support team will review it. Once approved, your account will be marked as **Verified**.",

  "بانتظار التوثيق":
    "If your KYC status is **Awaiting Review**, a decision has not yet been recorded. I cannot provide an unconfirmed completion time. Check the status in your Profile, or contact Support through **Messages**.",

  "كلمة المرور":
    "To change your password:\n1. Open **Profile**.\n2. Under **Security**, select **Change** next to Password.\n3. Enter your current password and your new password.\n\nIf you have completely forgotten your password, contact the support team for a reset.",

  "2FA":
    "Two-factor authentication (2FA) adds another layer of account security:\n1. Open **Profile**.\n2. Go to **Security**.\n3. Select **Enable** next to Two-Factor Authentication.\nWe strongly recommend enabling it to help protect your portfolio.",

  "حذف الحساب":
    "The platform currently does not show a verified self-service option for permanently deleting an investor account. Do not follow deletion steps or select controls that are not present. To request account closure or ask about record retention, contact Support through **Messages**. Do not assume that balances or records will be deleted automatically.",

  "تعديل الصورة":
    "To change your profile picture:\n1. Open **Profile**.\n2. Select **Upload** next to your avatar.\n3. Choose an image from your device.\nYour new picture will appear in the top bar and on the conversations page.",

  // ── Communication & Documents ────────────────────────────
  "رسالة":
    "To contact your manager:\n1. Open **Messages** from the side menu.\n2. Type your message in the field at the bottom and select **Send**.\n3. The support team will be notified. You can view replies on the same page.",

  "مستند":
    "To view documents, open the **Documents** page. It lists the files (such as reports and agreements) shared with you by the support team. You can download them with one click.",

  // ── Identity / Greetings ─────────────────────────────────
  "من أنت":
    "I am the Sorouh smart assistant. The platform is designed to manage investor relationships. You can use it to review your portfolio, deposit and withdrawal requests, and profits. The support team is responsible for financial decisions; I am here to help you use the platform.",

  "شكرا":
    "You're welcome! 🌟\nI'm glad I could help. Remember: your success matters to us. If you have another question, I'm here to help.\n\nWishing you success on your investment journey! 💚",

  // ── Bank Transfer / IBAN ─────────────────────────────────
  "iban":
    "Bank transfer details:\n1. Open **Deposit**.\n2. Choose the platform category (Saudi, Gulf, or Digital).\n3. Select the bank you want to transfer to.\n4. The destination card will show:\n   • Beneficiary name (Sorouh office).\n   • Full IBAN.\n   • Network/transfer warning (the transfer type must match: local or international).\n5. Select **Copy** to copy the IBAN.\n6. Make the transfer through your bank's app.\n\n⚠️ Use the same name registered on your account; otherwise, the transfer may be rejected.",

  "عملة رقمية":
    "Depositing cryptocurrency:\n1. Open **Deposit** and choose **Digital Platform**.\n2. Select the asset (BTC, ETH, USDT, etc.).\n3. The wallet address and network warning (TRC20, ERC20, etc.) will be displayed.\n4. Copy the address and send the amount from your wallet.\n5. Send the transaction ID (TXID) through **Messages** to help confirm the deposit.\n\n⚠️ Use the correct network. A transfer sent over the wrong network may be permanently lost.",

  "تغيير البنك":
    "To update your bank account:\n1. Open **Profile**.\n2. Go to **Bank Details**.\n3. Enter the new IBAN and bank name.\n4. Select **Save**.\n\n⚠️ You may be asked to upload a void cheque or a new bank statement. The stated usual review time is 24 hours; this is not a guarantee.",

  // ── Auth ─────────────────────────────────────────────────
  "نسيت كلمة المرور":
    "To reset your password:\n1. Open the **Sign In** page.\n2. Select **Forgot Password?**.\n3. Enter your registered email address.\n4. You should receive an email with a reset link within a few minutes.\n\nIf it does not arrive, check your **Spam** folder or contact Support.",

  "لا أستطيع الدخول":
    "If you cannot sign in, check that your email and password are entered correctly, and read the exact error message. If your account is locked or you see a message about too many attempts, follow the waiting period shown by the platform rather than relying on an estimate. If the issue continues, contact Support through a trusted channel.",

  "إشعار":
    "Notifications appear under the bell icon at the top of the screen:\n- Request notifications (approval or rejection).\n- Profit notifications.\n- Support messages.\n\nTo manage them, open **Profile → Notifications** and customize what you receive by email and inside the platform.",

  // ── Limits / Fees / Currency ─────────────────────────────
  "الحد الأدنى":
    "Actual transaction limits shown in the platform settings:\n- **Saudi banks:** SAR 100–500,000.\n- **Gulf banks:** 200–100,000 (AED/QAR).\n- **USDT (TRC20):** 10–100,000.\n- **USDT (ERC20):** 20–100,000.\n- **BTC:** 0.0005–5.\n- **ETH:** 0.01–50.\n\n⚠️ Actual platform and transfer fees are defined in your agreement. Check **Documents** or contact Support.",

  "الحد الأقصى":
    "Limits:\n- **Bank deposits:** SAR 100–500,000, depending on the bank.\n- **Bank withdrawals:** SAR 100–500,000.\n- **USDT:** 20–100,000 USDT.\n- **BTC:** 0.0005–5 BTC.\n- **ETH:** 0.01–50 ETH.\n\nThe minimum and maximum are displayed automatically when you select a bank or currency on the Deposit or Withdrawal page.",

  "الحدود":
    "Limits:\n- **Bank deposits:** SAR 100–500,000, depending on the bank.\n- **Bank withdrawals:** SAR 100–500,000.\n- **USDT:** 20–100,000 USDT.\n- **BTC:** 0.0005–5 BTC.\n- **ETH:** 0.01–50 ETH.\n\nThe minimum and maximum are displayed automatically when you select a bank or currency on the Deposit or Withdrawal page.",

  "الرسوم":
    "Fees charged to your account are defined in your Investor Agreement. Review **Documents → Investor Agreement (PDF)**.\n\nItems that generally apply:\n- **External bank transfer fees:** paid by the investor and vary by bank.\n- **Crypto network (gas) fees:** paid by the investor.\n- **Management fees:** as specified in your agreement.\n\n⚠️ Do not assume a specific fee. Check your agreement or contact Support.",

  "كيف أغيّر العملة":
    "To change the display currency:\n1. Open **Account → Preferred Currency**.\n2. Choose SAR, USD, AED, KWD, QAR, BHD, or OMR.\n3. The Dashboard, Portfolio, Transactions, Deposit, Withdrawal, and Calculator pages update their display.\n\n⚠️ This changes display formatting only. The underlying values do not change; the actual balance remains stored internally in Saudi riyals.",

  "تغيير العملة":
    "To change the display currency:\n1. Open **Account → Preferred Currency**.\n2. Choose SAR, USD, AED, KWD, QAR, BHD, or OMR.\n3. The Dashboard, Portfolio, Transactions, Deposit, Withdrawal, and Calculator pages update their display.\n\n⚠️ This changes display formatting only, not the underlying numeric values. The actual balance remains stored internally in Saudi riyals.",

  // ── Dashboard / Reports ──────────────────────────────────
  "لوحة التحكم":
    "The **Dashboard** displays:\n- Total balance (capital + profits − withdrawals).\n- Accumulated profits since the beginning.\n- ROI (profits ÷ capital).\n- Recent requests (pending, approved, or rejected).\n- Quick Deposit and Withdrawal actions.\n- A monthly performance chart.\n\nEach card can be selected to open its details.",

  "تقرير":
    "Reports:\n1. **My Portfolio → PDF Statement** for a comprehensive report.\n2. **Requests** for Excel/CSV exports.\n3. **Documents** for official reports, agreements, and signed statements.\n\nMonthly reports are published automatically on the first day of each month in **Documents**.",

  "كشف حساب":
    "To download an account statement:\n1. Open **My Portfolio**.\n2. Select **PDF Statement** at the top of the page.\n3. A new page opens with full details, including:\n   • Capital, profits, and current balance.\n   • All distributions and their dates.\n   • All transactions (deposits, withdrawals, and profits).\n   • Return metrics (ROI).\n4. Select **Print / Save PDF**.\n5. Choose **Save as PDF**.\n\n📄 The statement includes an official header and investor number.",

  // ── Sessions / Account ───────────────────────────────────
  "تسجيل الخروج":
    "To manage your sessions:\n1. Open **Profile → Security**.\n2. **Active Sessions** lists the devices signed in to your account.\n3. Select **End** next to a device to sign it out immediately.\n\nReview this list regularly and end any session you do not recognize.",

  "تسجيل خروج":
    "🚪 **To sign out:**\n- From **Account** → select the sign-out icon.\n\n🔒 **After signing out:** other device sessions remain active. End them from **Account → Sessions** if you wish.",

  "الجلسات":
    "Session management:\n1. Open **Account → Privacy & Security → Sessions**.\n2. Review signed-in devices (iPhone, Windows, etc.), including the displayed IP and time.\n3. Select **X** next to a device to end that session immediately.\n4. **End All Other Sessions** signs out every device except the current one.\n\n⚠️ Review this list regularly. If you see an unfamiliar session, change your password immediately.",

  "كيف أسجل":
    "The manager creates and approves your investment account first, then sends you an access activation link when you request access. Open the link, set your password, and sign in with your email and password. Your existing account, portfolio, and profits will appear without creating a duplicate account or new balance. If the link expires, ask the manager to issue a new one.",

  "لم يصلني رابط":
    "If you have not received the email activation link:\n1. Check your **Spam** or **Promotions** folder.\n2. Make sure your email address is correct and contains no spaces.\n3. Wait 5–10 minutes; delivery may be delayed.\n4. If it still does not arrive, contact Support through **Messages** using your registered email. The team can review activation manually.",

  "كيف أبدأ":
    "Welcome! Getting started:\n1. Sign in and update your profile (name, mobile number, and photo).\n2. Upload your identity documents (KYC); verification may be required for withdrawals.\n3. Add your bank account (IBAN and account-holder name).\n4. Submit a bank or crypto deposit request from **Deposit**.\n5. After the deposit is approved and processed, the portfolio value will appear on your **Dashboard**.\n6. Follow your profits in **My Portfolio**.\n\nFor help with any step, contact the support team through **Messages**.",

  // ── Metrics ──────────────────────────────────────────────
  "ROI":
    "ROI (Return on Investment):\n- **Formula:** (Profits ÷ Capital) × 100.\n- **Example:** Invest 1,000 and earn 200 in profit → ROI = 20%.\n- **Displayed in:** Dashboard, My Portfolio, and PDF reports.\n- In this platform, ROI is calculated using total capital, not only currently active investments.\n\n⚠️ ROI is not the same as IRR; IRR also accounts for timing.",

  "IRR":
    "IRR (Internal Rate of Return):\n- A metric that measures investment profitability while accounting for timing.\n- It appears under **Performance Metrics** on the Dashboard.\n\n⚠️ **Important:** If you see an implausible value (such as millions or billions of percent), it may indicate a known technical issue with IRR calculations over short periods. Contact Support immediately with the request number and a screenshot.\n\nFor a practical comparison, use ROI, which is also shown on the Dashboard.",

  "MOIC":
    "The three metrics as calculated in the platform:\n- **MOIC** = (current value + amounts withdrawn) ÷ capital. Example: 1.5x means a value equal to 1.5 times your capital has been realized or remains.\n- **DPI** = amounts withdrawn ÷ capital. It measures cash actually received.\n- **TVPI** = (current value + amounts withdrawn) ÷ capital; it represents total value relative to paid-in capital.\n\nThese metrics appear under **Performance Metrics** on the Dashboard.",

  // ── Investment concept ──────────────────────────────────
  "الاستثمار":
    "Sorouh is an **investor-relations management tool**, not a direct-investment or trading platform.\n- The support team/manager manages investments on your behalf.\n- You deposit funds; the support team manages the investment; credited profits appear in your portfolio.\n- You cannot select individual stocks or funds directly through the platform.\n\nTo ask about your investment strategy, contact your manager through **Messages**.",

  "استثمار مباشر":
    "Sorouh is an **investor-relations management tool**, not a direct-trading platform.\n- The support team/manager manages investments on your behalf.\n- You deposit funds; the support team manages the investment; credited profits appear in your portfolio.\n- You cannot select individual stocks or funds directly through the platform.\n\nTo ask about your investment strategy, contact your manager through **Messages**.",

  "مضمون":
    "⚠️ **Investing involves risk; returns are not guaranteed.**\n- The platform is an administrative tool and does not provide investment recommendations.\n- Your portfolio value may rise or fall.\n- Consult your financial adviser before making decisions.\n- The support team carries out decisions but does not guarantee profits.\n\nTo review your current portfolio performance, open **My Portfolio**.",

  "مخاطر":
    "⚠️ **Investing involves risk; returns are not guaranteed.**\n- The platform is an administrative tool and does not provide investment recommendations.\n- Your portfolio value may rise or fall.\n- Consult your financial adviser before making decisions.\n- The support team is responsible for carrying out decisions, not guaranteeing profits.\n\nTo view your current portfolio performance, open **My Portfolio**.",

  "توزيع الأرباح":
    "How profit distributions work:\n1. The support team determines the distribution amount periodically (monthly or quarterly, according to your account policy).\n2. The distribution is recorded in **My Portfolio → Profit History**.\n3. It is added to your available balance according to the platform's recorded process.\n4. You may request a withdrawal or leave the amount for reinvestment, subject to your account terms.\n\n📅 If a confirmed next distribution date is available, it may appear on the Dashboard under **Next Distribution**.",

  "الزكاة":
    "Taxes and Zakat:\n- The platform does **not calculate** Zakat or taxes.\n- Displayed values are gross and do not include Zakat or tax deductions.\n- Consult your accountant or the relevant Zakat and tax authority in your country.\n- You can download a PDF statement from My Portfolio for tax-record purposes.\n\n⚠️ The platform does not provide tax advice.",

  "الضرائب":
    "Taxes and Zakat:\n- The platform does **not calculate** Zakat or taxes.\n- Displayed values are gross and do not include Zakat or tax deductions.\n- Consult your accountant or the relevant Zakat and tax authority in your country.\n- You can download a PDF statement from My Portfolio for tax-record purposes.\n\n⚠️ The platform does not provide tax advice.",

  "وقت الإيداع":
    "I cannot guarantee a fixed deposit processing time. Bank transfers depend on the bank and verification. Digital transfers depend on the network, number of confirmations, and transaction review. Keep your transfer receipt or TXID, follow the instructions on the Deposit page, and verify the network and address before sending funds.",

  "تأخر":
    "If your request is delayed, open **Requests** and review its status, latest update, and rejection reason (if any). I cannot estimate a completion time that is not shown in the request data. Send the request number to Support through **Messages** if you need a human review.",

  "حالة الطلب":
    "To track a request:\n1. Open **Transactions**.\n2. Search by request number or use the tabs: All, Pending, Approved, and Rejected.\n3. Select a request to view:\n   • Request number (REQ-YYYYMMDD-XXXX).\n   • Status and latest update.\n   • Amount and currency.\n   • Rejection reason, if rejected.\n   • Transfer destination details, if an approved deposit.\n\nStatuses may progress from Under Review to Approved, then Executed, Rejected, or Cancelled.",

  // ── Personal info ────────────────────────────────────────
  "تغيير البريد":
    "To change your email address:\n- The email field is **locked** in the current interface for security reasons.\n- Contact Support through **Messages** and provide: your old email, the requested new email, and an identity image for verification.\n- The stated review period is 24 hours; this is not a guarantee.",

  "تغيير الجوال":
    "To update your mobile number:\n1. Open **Account → Personal Information**.\n2. Find the **Mobile Number** field.\n3. Enter the new number in international format (for example, +966...).\n4. Select **Save Changes**.\n\n⚠️ Your mobile number may be used to verify your identity during account recovery.",

  "الرقم الوطني":
    "National ID number:\n- It is requested only when submitting KYC documents.\n- It is not displayed on your public profile.\n- It is used for legal matching with your bank account.\n- If it is recorded incorrectly, contact Support to request a correction.",

  "تغيير الاسم":
    "To change your registered name:\n1. Open **Account → Personal Information**.\n2. Edit the **Full Name** field.\n3. Save your changes.\n\n⚠️ If your KYC status is Verified, changing your name requires reverification. Contact Support with an updated identity document.\n\nYour name must match the name on your bank account; otherwise, a withdrawal may be rejected.",

  // ── Data export / ownership ──────────────────────────────
  "تصدير البيانات":
    "To export your data:\n1. Open **Account → Advanced Options → Export Data**.\n2. A JSON file is downloaded containing your personal information, bank accounts, KYC documents, and request history.\n\n📁 Store the file securely and do not share it with anyone.",

  "فتح حساب لشخص آخر":
    "An investor cannot open an account on behalf of another person.\n- Each account is associated with one investor and that investor's identity.\n- To open an account for a company or fund, contact Support directly; this requires a special process.\n- Joint accounts require a signed agreement and the identities of all parties.\n\n⚠️ Creating fictitious accounts may expose the responsible person to legal liability.",

  "الأسهم":
    "Sorouh does **not provide direct trading**.\n- You do not select individual stocks or specific funds.\n- The support team manages investments on your behalf according to your policy; review your Investor Agreement.\n- The platform displays **administrative reports** about your portfolio.\n\nIf you want to discuss a specific investment, contact your manager.",

  "نسبة الملكية":
    "To view your share:\n- Open **My Portfolio**.\n- Find the **Total Portfolio Value** card.\n- Review the metrics for capital, profits, ROI, and MOIC.\n\nYour exact ownership percentage (for example, 3.5% of a particular fund) is stated in your **Investor Agreement** under Documents.",

  "الاستفسار عن استثمار":
    "Your current portfolio value:\n- Appears on the Dashboard in the NAV card.\n- The displayed data is refreshed every 15 seconds where LiveData is available.\n- It includes capital + accumulated profits − withdrawals.\n\n⚠️ The value is based on the latest valuation from the support team and may lag behind the actual market value.",

  "الاستعلام عن محفظتي":
    "To view your current balance:\n- **Quick view:** Dashboard → NAV.\n- **Detailed view:** My Portfolio → full details.\n- **At a glance:** the balance may also appear in the screen header.\n\nBalance = capital + accumulated profits − completed withdrawals.",

  "تحويل لمستثمر آخر":
    "Transfers between investors are **not currently supported**.\n- You cannot send funds to another investor.\n- Withdrawals are available only to your bank account or digital wallet.\n- For transfers between relatives or companies, contact Support (subject to a special agreement).\n\n⚠️ The platform does not allow internal transfers between accounts.",

  // ── Misc FAQ ─────────────────────────────────────────────
  "الاستفسار عن كود":
    "If you have lost access to your authenticator app, do not share verification codes or passwords with anyone. Use the official account recovery path shown on the sign-in page, or contact Support to verify your identity. I cannot disable or bypass 2FA on your behalf.",

  "موقع الشركة":
    "The official office address is shown in:\n- **Privacy Policy** (in the footer).\n- **Investor Agreement** (Documents).\n\n📍 It is not shown on this public page. For official contact:\n- Use **Messages** (fastest).\n- Use the email listed in **Privacy Policy**.\n- We do not receive visitors without a prior appointment.",

  "تحديث البيانات البنكية":
    "To update your bank account:\n1. Open **Account → Bank Accounts**.\n2. Select **Add Account**.\n3. Enter: bank name, account holder name, new IBAN.\n4. Select **Save**.\n5. Optionally mark it as default.\n\n⚠️ **Before withdrawing:** the IBAN must match your registered name, otherwise the request will be rejected.\n\n✅ To verify before withdrawing, make a small test transfer of SAR 1 from your bank and confirm that it arrives.",

  "حساب موقوف":
    "If your account is suspended:\n- A **Your account is suspended** message appears along with the reason.\n- Contact Support through the official email (Messages may be locked).\n- Common reasons: suspicious activity, expired documents, or a legal complaint.\n\n📧 Email Support with your ID image to request a review.",

  "طلب إلغاء الحساب":
    "There is currently no verified self-service option for closing your account. If you want to close the account or review the data retention policy, contact Support and request written clarification before taking any financial action. Do not withdraw or transfer funds based on assumptions from the assistant.",

  "سؤال عشوائي":
    "If I cannot answer accurately, you can:\n1. Rephrase your question in simple words (for example: \"How do I withdraw?\").\n2. Review **Account → FAQ**.\n3. Contact the human support team through **Messages**.\n\n📋 I can help with:\n- Deposits and withdrawals.\n- KYC verification.\n- Profits and financial metrics.\n- Currency display and security.\n- Account management.",

  "لماذا أنا هنا":
    "Your Sorouh account was created by **the support team/manager responsible for you** — not through self-registration on the platform.\n\n- The platform does not display creation details (who created it, why, or with what permissions) in the interface.\n- We recommend changing your password immediately from **Account → Privacy & Security → Password**.\n\n❓ To ask why the account was created or who is responsible for you:\n- Open **Messages**.\n- Write a direct message to the team; the person responsible for your account will reply.",

  "من هو مديري":
    "The platform **does not display a specific manager name** in the interface.\n- Any messages shown under **Technical Support** come from the manager team responsible for you.\n- This team approves deposit and withdrawal requests and posts profit distributions.\n- To contact them: **Messages → Technical Support conversation**.\n\n❓ If you need your manager's name personally, request it through a direct message on the **Messages** page.",

  // ── Greetings ────────────────────────────────────────────
  "مرحبا":
    "Welcome! 🌟\nWelcome to Sorouh! I am the smart assistant — happy to help at any time with any question.\n\nHow can I help you today?\n- 💰 Deposit or withdraw\n- 📊 Your portfolio and profits\n- 🛡️ Security and KYC verification\n- 💱 Currencies and exchange rates\n- 📄 Statements and reports\n\nPlease ask in any wording you prefer — I understand you.",

  "hi":
    "Welcome! 🌟\nI'm the Sorouh smart assistant. I can help you with deposits, withdrawals, KYC, portfolio, and more.\n\n☝️ For full support, please write in Arabic — the platform is in Arabic, and I'll understand you better.",

  "السلام عليكم":
    "Peace be upon you and God's mercy and blessings! 🌟\nWelcome to Sorouh. I am the smart assistant, ready to serve you professionally and positively.\n\nHow can I help you today? You can ask me about:\n- Deposit and withdrawal operations\n- Your portfolio and profits\n- Identity verification (KYC)\n- Security and account protection\n\nI am here for you.",

  "كيف حالك":
    "I'm well, thank God — and I hope you are too! 😊\nI am always here to help with positive energy and full focus. Ready to assist with any question about your portfolio or account.\n\nWhat can I do for you today?",

  "هل تفهم":
    "Absolutely! 🧠\nI am a rule-based assistant trained on more than 75 platform-specific scenarios. I can understand your questions even if written in dialect or a different style, and I will guide you to the right answer.\n\nTry asking me in any phrasing — I will understand you. For deeper details, the human support team is available on the **Messages** page. 🤝",

  "محتاج مساعده":
    "On it! 💪\nI am here to help and I will not spare any effort until you find the solution.\n\nTell me exactly where you need help:\n- Sign-in issue?\n- Deposit or withdrawal question?\n- Identity verification (KYC)?\n- Updating your details?\n\nWrite your question in your own words and I will guide you to the right step immediately. If it is more complex, I will connect you to the human support team in seconds. 🤝",

  "هل أنت حقيقي":
    "I am a rule-based, context-aware assistant — not an LLM, but I respond accurately.\n- ✅ I understand your context: balance, KYC, and pending requests.\n- ✅ I know which page you are on.\n- ✅ I tolerate typos and dialects.\n- ❌ I do not handle very complex questions — contact the human support team.",

  // ── Platform guide ───────────────────────────────────────
  "كيف أستخدم المنصة":
    "🗺️ **Quick guide:**\n\n- 🏠 Home — performance dashboard\n- 💼 Portfolio — your investments + PDF statement\n- 📋 Transactions — your requests and their statuses\n- 🔔 Notifications — alerts\n- ⚙️ Account — your details, KYC, bank, security\n\n**Quick actions:**\n- 💰 Deposit / 💸 Withdraw\n- 📊 PDF statement\n- 📈 Return calculator",

  "كيف أرى طلباتي":
    "📋 **Your requests:**\n1. Open **Transactions** in the bottom bar\n2. Tabs: All / Pending / Approved / Rejected\n3. Select any request to view full details\n\n💡 Each request has an ID: `REQ-YYYYMMDD-XXXX`",

  "رقم حسابي":
    "🆔 **Your account number:**\n\nIt appears on the **Transactions** page (green card at the top) in the format `INV-XXXX`.\n\n💡 Use it when contacting Support to speed up the response.",

  "كيف أطلع تقرير":
    "📄 **To download a PDF statement:**\n1. Open **Portfolio**\n2. Select **PDF Statement**\n3. Select **Print / Save PDF** → **Save as PDF**\n\n📋 Includes: capital, profits, distributions, requests, ROI.\n\n💡 It carries an official header and investor number.",

  // ── Bank account management ──────────────────────────────
  "كيف أضيف حساب بنكي":
    "🏦 **To add a bank account:**\n1. **Account → Bank Accounts**\n2. Select **+ Add Account**\n3. Enter: bank name + account holder name + IBAN\n4. Save\n\n⚠️ **For withdrawals:** the account holder name must match your registered name.",

  "كيف أحذف حساب بنكي":
    "To archive a bank account so it is no longer used, open **Profile** and go to the Bank Accounts section, then choose the archive action if it is displayed for that account. Archiving does not necessarily mean the record is permanently deleted. I cannot confirm that a specific button or additional condition is displayed without reviewing the actual screen.",

  "كيف أغير صورتي":
    "📸 **To change your picture:**\n1. **Account → Personal Information**\n2. Tap your avatar circle\n3. Choose an image from your device\n\n✅ It appears immediately in your profile, the top bar, and Messages.",

  "كيف أنسخ الآيبان":
    "📋 **To copy:**\n\n**IBAN (bank):** Deposit → Bank → choose the bank → copy icon.\n\n**Address (crypto):** Deposit → Crypto → choose the currency → copy.\n\n✅ The button shows **✓ Copied** for one and a half seconds.",

  // ── Requests management ──────────────────────────────────
  "كيف ألغي طلبي":
    "❌ **To cancel a request:**\n1. **Transactions**\n2. Find the pending request (under the **Pending** tab)\n3. Select the **Cancel** button (yellow)\n4. Confirm\n\n⚠️ Cancellation is not possible after approval.\n\n💡 If the request is already approved, contact Support immediately.",

  "تعديل طلب":
    "✏️ **To modify:**\n1. **Transactions → find the request**\n2. If it is pending → select **Cancel**\n3. Submit a new request with the correct amount\n\n⚠️ If the request is approved: contact Support.",

  // ── Calculator / Portfolio concepts ──────────────────────
  "كيف أحسب العائد":
    "🧮 **Return calculator:**\n1. **Account → Return Calculator**\n2. Enter: amount + period + rate\n3. Select **Calculate**\n\n📊 4 scenarios: conservative (5%) / moderate (8%) / optimistic (12%) / pessimistic (-20%).\n\n⚠️ Estimates only.",

  "كيف تعمل المحفظة":
    "💼 **Your portfolio:**\n\n**It consists of:**\n- Capital (original amount)\n- Accumulated profits\n- NAV (current value)\n\n**You can:** view performance (ROI/MOIC/IRR), download a PDF statement, and submit a withdrawal request.\n\n**Managed by:** the support team. The platform is an administrative tool, not a trading platform.",

  "ما التوزيع القادم":
    "I do not see a confirmed next distribution date in your current context. Check the Distributions page or the Dashboard if it displays a specific date. I cannot infer a future date or amount without a confirmed record.",

  // ── App / PWA ────────────────────────────────────────────
  "هل يوجد تطبيق":
    "📱 **Install the platform as an app (PWA):**\n\n**iPhone:** Safari → Share → **Add to Home Screen**\n**Android:** Chrome → menu ⋮ → **Install app**\n\n✅ No App Store required.",

  // ── Security advice ──────────────────────────────────────
  "كيف أحافظ على أمان حسابي":
    "🛡️ **Security tips:**\n\n**Do:**\n- ✅ Enable 2FA\n- ✅ Change your password periodically\n- ✅ Review **Active Sessions**\n\n**Don't:**\n- ❌ Never share your password\n- ❌ Never share your 2FA code (Support does not need it)\n- ❌ Do not transfer funds outside the platform",

  "نسيت كلمة المرور وما أقدر أدخل":
    "🔐 **Sign-in issues:** Use the password recovery option if it is shown on the sign-in page. If you see a lockout or too-many-attempts message, follow the instructions and wait the duration shown in the message itself. Do not send your password or 2FA code to Support.",

  // ── Activity / NAV ───────────────────────────────────────
  "آخر النشاطات":
    "📊 **To view your latest activity:**\n- **Dashboard:** Recent Activity card\n- **Transactions:** full list\n- **Portfolio:** distributions history\n\n💡 For a full download: **Portfolio → PDF Statement**.",

  "ما هو NAV":
    "📊 **NAV (Net Asset Value):** the figure the platform displays for portfolio value according to the approved financial record. It may differ from the available withdrawal balance if funds are reserved for pending requests. Rely on the figures shown on the Portfolio page and do not assume a fixed refresh interval unless the interface displays one.",

  "الفرق بين NAV والرصيد":
    "💡 **The difference:**\n\n**NAV:** the total value of everything you own.\n**Available balance:** NAV − pending requests.\n\n**Example:**\n- NAV = 1,000\n- Pending withdrawal request = 200\n- Available = 800",
};

// ── Lookup helpers ───────────────────────────────────────────

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/\s+/g, " ");
}

const normalizedEnglishMap: Record<string, string> = Object.fromEntries(
  Object.entries(assistantResponsesEnglish).map(([key, value]) => [
    normalizeKey(key),
    value,
  ])
);

/**
 * Return the English equivalent of a knowledge-base reply.
 *
 * The caller passes the entry's patterns array (Arabic). We try:
 *   1. Exact match on any pattern (usually patterns[0]).
 *   2. Normalized match on any pattern.
 *   3. Fallback: return the source text unchanged.
 */
export function getEnglishAssistantResponse(
  patterns: string[],
  sourceResponse: string
): string {
  if (!Array.isArray(patterns) || patterns.length === 0) {
    return sourceResponse;
  }

  for (const pattern of patterns) {
    if (typeof pattern !== "string" || !pattern.trim()) continue;
    if (assistantResponsesEnglish[pattern]) {
      return assistantResponsesEnglish[pattern];
    }
  }

  for (const pattern of patterns) {
    if (typeof pattern !== "string" || !pattern.trim()) continue;
    const key = normalizeKey(pattern);
    if (normalizedEnglishMap[key]) {
      return normalizedEnglishMap[key];
    }
  }

  return sourceResponse;
}
