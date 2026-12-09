// Daftar produk & harga. Kunci = productId yang dikirim dari frontend.
const products = {
  // Produk premium per tool + durasi
  "premium-1d-getcode":       { name: "Get Code HTML · 1 Hari",   price: 1000,  kind: "premium", toolId: "getcode",       planId: "1d"   },
  "premium-3d-getcode":       { name: "Get Code HTML · 3 Hari",   price: 2000,  kind: "premium", toolId: "getcode",       planId: "3d"   },
  "premium-perm-getcode":     { name: "Get Code HTML · Permanen", price: 5000,  kind: "premium", toolId: "getcode",       planId: "perm" },

  "premium-1d-zenfixmotion":  { name: "Zenfix Motion · 1 Hari",   price: 1000,  kind: "premium", toolId: "zenfixmotion",  planId: "1d"   },
  "premium-3d-zenfixmotion":  { name: "Zenfix Motion · 3 Hari",   price: 2000,  kind: "premium", toolId: "zenfixmotion",  planId: "3d"   },
  "premium-perm-zenfixmotion":{ name: "Zenfix Motion · Permanen", price: 5000,  kind: "premium", toolId: "zenfixmotion",  planId: "perm" },

  "premium-1d-chatgpt":       { name: "ChatGPT Pro · 1 Hari",     price: 1000,  kind: "premium", toolId: "chatgpt",       planId: "1d"   },
  "premium-3d-chatgpt":       { name: "ChatGPT Pro · 3 Hari",     price: 2000,  kind: "premium", toolId: "chatgpt",       planId: "3d"   },
  "premium-perm-chatgpt":     { name: "ChatGPT Pro · Permanen",   price: 5000,  kind: "premium", toolId: "chatgpt",       planId: "perm" },

  "premium-1d-chatgpt2":      { name: "ChatGPT Pro (AI) · 1 Hari",price: 1000,  kind: "premium", toolId: "chatgpt2",      planId: "1d"   },
  "premium-3d-chatgpt2":      { name: "ChatGPT Pro (AI) · 3 Hari",price: 2000,  kind: "premium", toolId: "chatgpt2",      planId: "3d"   },
  "premium-perm-chatgpt2":    { name: "ChatGPT Pro (AI) · Permanen", price: 5000, kind: "premium", toolId: "chatgpt2",    planId: "perm" },

  "premium-1d-komik":         { name: "Komiku · 1 Hari",          price: 1000,  kind: "premium", toolId: "komik",         planId: "1d"   },
  "premium-3d-komik":         { name: "Komiku · 3 Hari",          price: 2000,  kind: "premium", toolId: "komik",         planId: "3d"   },
  "premium-perm-komik":       { name: "Komiku · Permanen",        price: 5000,  kind: "premium", toolId: "komik",         planId: "perm" },

  // Produk toko fisik lama (opsional, tetap ada biar kompatibel)
  "kaos-polos":   { name: "Kaos Polos",        price: 85000, kind: "physical" },
  "tote-bag":     { name: "Tote Bag Kanvas",   price: 45000, kind: "physical" },
  "stiker-pack":  { name: "Paket Stiker",      price: 15000, kind: "physical" }
};

module.exports = products;
