// Daftar tampilan saja. Harga yang dipakai tetap harga di netlify/functions/lib/products.js
const PRODUCTS = [
  { id: "kaos-polos", name: "Kaos Polos", price: 85000 },
  { id: "tote-bag", name: "Tote Bag Kanvas", price: 45000 },
  { id: "stiker-pack", name: "Paket Stiker", price: 15000 },
];

const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");
const $ = (id) => document.getElementById(id);

const dialog = $("pay");
const stateEl = $("state");
let pollTimer = null;
let tickTimer = null;

function setState(text, cls = "") {
  stateEl.textContent = text;
  stateEl.className = "state " + cls;
}

function stopTimers() {
  clearInterval(pollTimer);
  clearInterval(tickTimer);
}

function renderProducts() {
  const list = $("products");
  PRODUCTS.forEach((p) => {
    const li = document.createElement("li");
    const info = document.createElement("div");
    const name = document.createElement("div");
    const price = document.createElement("div");
    name.className = "name";
    price.className = "price";
    name.textContent = p.name;
    price.textContent = rupiah(p.price);
    info.append(name, price);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Beli";
    btn.addEventListener("click", () => buy(p.id, btn));

    li.append(info, btn);
    list.append(li);
  });
}

async function buy(productId, btn) {
  btn.disabled = true;
  try {
    const res = await fetch("/.netlify/functions/create-qris", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal membuat QRIS");
    openPayment(data);
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
  }
}

function openPayment(data) {
  stopTimers();
  $("pay-title").textContent = data.product;
  $("qr").src = data.qr_url;
  $("total").textContent = rupiah(data.total_amount);
  setState("Menunggu pembayaran...");
  dialog.showModal();

  const expiry = new Date(data.expiry_at).getTime();

  tickTimer = setInterval(() => {
    const left = Math.max(0, Math.floor((expiry - Date.now()) / 1000));
    if (left === 0) {
      stopTimers();
      setState("Tagihan kedaluwarsa. Tutup dan buat tagihan baru.", "bad");
      return;
    }
    const m = String(Math.floor(left / 60)).padStart(2, "0");
    const s = String(left % 60).padStart(2, "0");
    setState(`Menunggu pembayaran... ${m}:${s}`);
  }, 1000);

  pollTimer = setInterval(async () => {
    try {
      const res = await fetch("/.netlify/functions/check-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction_id: data.transaction_id }),
      });
      const out = await res.json();
      if (out.status === "Success") {
        stopTimers();
        setState("Pembayaran diterima. Terima kasih!", "ok");
      }
    } catch (_) {
      /* coba lagi di putaran berikutnya */
    }
  }, 5000);
}

$("close").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", stopTimers);

renderProducts();
