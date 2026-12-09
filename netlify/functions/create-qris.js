const products = require("./lib/products");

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

  let productId;
  try {
    ({ productId } = JSON.parse(event.body || "{}"));
  } catch {
    return json(400, { error: "Body harus JSON" });
  }

  const product = products[productId];
  if (!product) return json(400, { error: "Produk tidak ditemukan" });

  const externalId = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  try {
    const res = await fetch(`${base}/api/qris/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-KEY": apiKey },
      body: JSON.stringify({ amount: product.price, external_id: externalId }),
    });
    const out = await res.json();

    if (!res.ok || !out.success) {
      return json(502, { error: out.message || out.error || "Gagal membuat QRIS" });
    }

    const d = out.data;
    const qrUrl = String(d.qr_url).replace(/^https?:\/\/localhost:\d+/, base);

    return json(200, {
      transaction_id: d.transaction_id,
      product: product.name,
      productId,
      kind: product.kind || "physical",
      toolId: product.toolId || null,
      planId: product.planId || null,
      total_amount: d.total_amount,
      qr_url: qrUrl,
      expiry_at: d.expiry_at,
    });
  } catch (err) {
    return json(502, { error: "Tidak bisa menghubungi AirPay" });
  }
};
