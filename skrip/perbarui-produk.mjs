// Ambil daftar produk dari n8n (KT10) lalu tulis produk/produk.json dan produk/foto/*.webp.
// Repo ini publik: yang disimpan cuma nomor, nama, link affiliate, dan foto.
// Kalau n8n sedang mati atau jawabannya kosong, daftar lama dibiarkan.
import fs from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";

const SUMBER = process.env.SUMBER || "https://n8n.adenurihsan.com/webhook/kt-produk";
const BERKAS = "produk/produk.json";
const lama = JSON.parse(fs.readFileSync(BERKAS, "utf8"));
const biarkan = (sebab) => { console.log(`::warning::${sebab} Daftar lama tetap dipakai.`); process.exit(0); };
const ambil = (url) => fetch(url, { signal: AbortSignal.timeout(60000) });

let data;
try {
  const r = await ambil(SUMBER);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  data = await r.json();
} catch (e) { biarkan(`n8n belum bisa dibaca (${e.message}).`); }
if (!Array.isArray(data.produk)) biarkan("Jawaban n8n tidak berisi daftar produk.");

const produk = [];
for (const p of data.produk) {
  const id = String(p.id || "").trim();
  const nama = String(p.nama || "").replace(/\s+/g, " ").trim().slice(0, 100);
  const link = String(p.link || "").trim();
  if (!/^KT\d{3,}$/.test(id) || !nama || !/^https:\/\/s\.shopee\.co\.id\/[\w-]+(\?\S*)?$/.test(link) || produk.some((x) => x.id === id)) {
    console.log(`Dilewati: ${JSON.stringify(id)}`);
    continue;
  }
  let foto = "";
  const asal = String(p.foto || "").trim();
  if (/^https:\/\//.test(asal)) {
    // nama berkas ikut alamat foto, jadi foto yang diganti di sheet ikut berganti di sini
    const berkas = `produk/foto/${id}-${createHash("sha256").update(asal).digest("hex").slice(0, 8)}.webp`;
    try {
      if (!fs.existsSync(berkas)) {
        const r = await ambil(asal);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        await sharp(Buffer.from(await r.arrayBuffer())).rotate().resize(480, 480, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).webp({ quality: 80 }).toFile(berkas);
      }
      foto = `/${berkas}`;
    } catch (e) {
      console.log(`::warning::Foto ${id} gagal diambil (${e.message}).`);
      foto = lama.produk.find((x) => x.id === id)?.foto || "";
    }
  }
  produk.push({ id, nama, link, foto });
}
if (!produk.length && lama.produk.length) biarkan("Tidak ada produk yang lolos.");

// "dicek" berganti tiap bulan supaya selalu ada commit: GitHub mematikan jadwal repo publik yang diam 60 hari.
fs.writeFileSync(BERKAS, JSON.stringify({ dicek: new Date().toISOString().slice(0, 7), produk }, null, 2) + "\n");
const dipakai = new Set(produk.map((p) => p.foto));
for (const f of fs.readdirSync("produk/foto")) if (f.endsWith(".webp") && !dipakai.has(`/produk/foto/${f}`)) fs.rmSync(`produk/foto/${f}`);
console.log(`${produk.length} produk di halaman: ${produk.map((p) => p.id).join(", ") || "-"}`);
