
const BASE_URL =
  process.env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

function getCallbackUrl(): string {
  const callbackUrl = new URL(requiredEnv("MPESA_CALLBACK_URL"));
  const callbackToken = requiredEnv("MPESA_CALLBACK_TOKEN");

  if (
    callbackUrl.protocol !== "https:" ||
    !/^[a-zA-Z0-9_-]{32,}$/.test(callbackToken)
  ) {
    throw new Error("Invalid M-Pesa callback configuration.");
  }

  callbackUrl.searchParams.set("token", callbackToken);

  return callbackUrl.toString();
}

export async function getMpesaToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const key = requiredEnv("MPESA_CONSUMER_KEY");
  const secret = requiredEnv("MPESA_CONSUMER_SECRET");

  const credentials = Buffer.from(`${key}:${secret}`).toString("base64");

  const response = await fetch(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    },
  );

  const data = await response.json() as {
    access_token?: string;
    expires_in?: string;
  };

  if (!response.ok || !data.access_token) {
    throw new Error("Unable to authenticate with M-Pesa.");
  }

  const expiresIn = Number(data.expires_in || 3600);

  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + Math.max(expiresIn - 60, 60) * 1000;

  return cachedToken;
}

export function getMpesaTimestamp(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return (
    values.year +
    values.month +
    values.day +
    values.hour +
    values.minute +
    values.second
  );
}

export function getMpesaPassword(timestamp: string): string {
  const shortcode = requiredEnv("MPESA_SHORTCODE");
  const passkey = requiredEnv("MPESA_PASSKEY");

  return Buffer.from(
    `${shortcode}${passkey}${timestamp}`,
  ).toString("base64");
}

export async function initiateStkPush(input: {
  phone: string;
  amount: number;
  accountReference: string;
  transactionDescription: string;
}) {
  const token = await getMpesaToken();
  const timestamp = getMpesaTimestamp();
  const shortcode = requiredEnv("MPESA_SHORTCODE");
  const callbackUrl = getCallbackUrl();

  const response = await fetch(
    `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: getMpesaPassword(timestamp),
        Timestamp: timestamp,
        TransactionType:
          process.env.MPESA_TRANSACTION_TYPE ||
          "CustomerPayBillOnline",
        Amount: input.amount,
        PartyA: input.phone,
        PartyB: shortcode,
        PhoneNumber: input.phone,
        CallBackURL: callbackUrl,
        AccountReference: input.accountReference.slice(0, 12),
        TransactionDesc: input.transactionDescription.slice(0, 13),
      }),
    },
  );

  const data = await response.json() as {
    MerchantRequestID?: string;
    CheckoutRequestID?: string;
    ResponseCode?: string;
    ResponseDescription?: string;
    CustomerMessage?: string;
    errorMessage?: string;
  };

  if (
    !response.ok ||
    data.ResponseCode !== "0" ||
    !data.CheckoutRequestID
  ) {
    throw new Error(
      data.errorMessage ||
      data.ResponseDescription ||
      "M-Pesa STK Push request failed.",
    );
  }

  return data;
}

export function normalizeMpesaPhone(phone: string): string | null {
  const cleaned = phone.replace(/[\s\-+]/g, "");

  let normalized = cleaned;

  if (/^0[17]\d{8}$/.test(cleaned)) {
    normalized = `254${cleaned.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(cleaned)) {
    normalized = `254${cleaned}`;
  }

  return /^254[17]\d{8}$/.test(normalized)
    ? normalized
    : null;
}

export async function queryStkPush(checkoutRequestId: string) {
  const token = await getMpesaToken();
  const timestamp = getMpesaTimestamp();
  const shortcode = requiredEnv("MPESA_SHORTCODE");

  const response = await fetch(
    `${BASE_URL}/mpesa/stkpushquery/v1/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: getMpesaPassword(timestamp),
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }),
    },
  );

  const data = await response.json() as {
    ResponseCode?: string;
    ResultCode?: string | number;
    ResultDesc?: string;
    errorMessage?: string;
  };

  if (!response.ok || data.ResponseCode !== "0") {
    throw new Error(
      data.errorMessage || "M-Pesa transaction verification failed.",
    );
  }

  return data;
}
