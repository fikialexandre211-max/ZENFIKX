const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  body: JSON.stringify(body),
});

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
      body: "",
    };
  }
  if (event.httpMethod !== "POST") return json(405, { error: "Method tidak diizinkan" });

  const apiKey = process.env.AIRPAY_API_KEY;
  const base = process.env.AIRPAY_BASE_URL || "https://airpaygateway.site";
  if (!apiKey) return json(500, { error: "AIRPAY_API_KEY belum diatur di Netlify" });

  let id;
  try {
    ({ transaction_id: id } = JSON.parse(event.body || "{}"));
  } catch {
    return json(400, { error: "Body harus JSON" });
  }
  if (!/^ORD-[A-Za-z0-9-]+$/.test(id || "")) return json(400, { error: "ID transaksi tidak valid" });

  try {
    const res = await fetch(`${base}/api/qris/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-KEY": apiKey },
      body: JSON.stringify({ transaction_id: id }),
    });
    const out = await res.json().catch(() => ({}));
    const status = out?.data?.status || "Pending";

    return json(200, {
      status,
      paid_at: out?.data?.paid_at || null,
      amount: out?.data?.amount || null,
    });
  } catch {
    return json(502, { error: "Tidak bisa menghubungi AirPay" });
  }
};
