const PRIVATE_DEPOSIT_FIELDS = [
  "destinationIban", "destinationAccountHolder", "destinationWalletAddress",
  "walletAddress", "iban", "bankAccountNumber", "swiftCode",
];

export function requestForInvestor<T extends Record<string, any>>(request: T): T {
  const safe = { ...request } as Record<string, any>;
  if (safe.type !== "deposit") return safe as T;
  if (safe.details && typeof safe.details === "object") {
    safe.details = { ...safe.details };
    for (const key of PRIVATE_DEPOSIT_FIELDS) delete safe.details[key];
  }
  // Transfer instructions are only exposed after an explicit manager approval.
  if (safe.status !== "approved" && safe.status !== "executed") {
    delete safe.depositInstructions;
  } else if (safe.depositInstructions && typeof safe.depositInstructions === "object") {
    safe.depositInstructions = { ...safe.depositInstructions };
  }
  return safe as T;
}
