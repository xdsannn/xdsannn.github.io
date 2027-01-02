const $ = (id) => document.getElementById(id);

// ---------- Login TikTok (form-nya ada di /tiktok-login.html) ----------
const q = new URLSearchParams(location.search);
if (q.get("code")) {
  $("isi").value = q.get("code");
  $("kode").hidden = false;
  $("copy").onclick = async () => {
    await navigator.clipboard.writeText($("isi").value);
    $("copy").textContent = "Tersalin ✓";
  };
}
if (q.get("error")) {
  $("galat").textContent = `TikTok: ${q.get("error")} ${q.get("error_description") || ""}`;
  $("galat").hidden = false;
}

// ---------- Daftar produk ----------
const buat = (tag, kelas, teks) => {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks) e.textContent = teks;
  return e;
};

function kartu(p, i) {
  const li = buat("li");
  const foto = buat("div", "foto");
  const tanpaFoto = () => foto.replaceChildren(p.id);
  if (p.foto) {
    const img = buat("img");
    img.alt = "";
    img.width = img.height = 480;
    if (i > 3) img.loading = "lazy";
    img.onerror = tanpaFoto;
    img.src = p.foto;
    foto.append(img);
  } else tanpaFoto();
  const isi = buat("div", "isi");
  const beli = buat("a", "beli", "Beli di Shopee");
  beli.href = p.link;
  beli.target = "_blank";
  beli.rel = "sponsored nofollow noopener";
  beli.setAttribute("aria-label", `Beli ${p.nama} di Shopee`);
  isi.append(buat("span", "nomor", p.id), buat("span", "nama", p.nama), beli);
  li.append(foto, isi);
  return li;
}

const polos = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

async function mulai() {
  const r = await fetch("/produk/produk.json", { cache: "no-cache" });
  if (!r.ok) throw new Error(r.status);
  const { produk } = await r.json();
  const tampil = () => {
    const kata = polos($("cari").value).split(" ").filter(Boolean);
    const hasil = produk.filter((p) => kata.every((k) => polos(`${p.id} ${p.nama}`).includes(k)));
    $("daftar").replaceChildren(...hasil.map(kartu));
    $("info").hidden = hasil.length > 0;
    $("info").textContent = produk.length ? "Tidak ketemu. Coba kata yang lebih pendek." : "Produk pertama segera tampil di sini.";
  };
  $("cari-kotak").hidden = produk.length < 2;
  $("cari").oninput = tampil;
  tampil();
}
mulai().catch(() => { $("info").textContent = "Daftar produk gagal dimuat. Coba buka ulang halaman ini."; });
