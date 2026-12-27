// Logika perhitungan: tidak bergantung pada browser, bisa diuji di Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RekapCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  function normalize(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function toNumber(v) {
    if (typeof v === 'number') return v;
    const n = Number(String(v == null ? '' : v).replace(/[^0-9.-]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  // Cari baris header (yang memuat kolom Nama, Jumlah, dan Total/Subtotal).
  function findHeader(rows) {
    for (let i = 0; i < rows.length; i++) {
      const cells = (rows[i] || []).map(normalize);
      const hasNama = cells.includes('nama');
      const hasJumlah = cells.includes('jumlah');
      const hasTotal = cells.includes('total') || cells.includes('subtotal');
      if (hasNama && hasJumlah && hasTotal) return i;
    }
    return -1;
  }

  // names: daftar nama menu persis (tanpa membedakan huruf besar/kecil)
  // opts.includeOpenFood: ikutkan item Open Food (input manual / menu lama)
  function summarize(rows, names, opts) {
    opts = opts || {};
    const includeOpenFood = opts.includeOpenFood !== false;
    const hi = findHeader(rows);
    if (hi < 0) {
      return { error: 'Kolom "Nama", "Jumlah", dan "Total" tidak ditemukan. Pastikan file adalah Laporan Item Sales.' };
    }
    const header = rows[hi].map(normalize);
    const col = {
      kode: header.indexOf('kode'),
      nama: header.indexOf('nama'),
      kategori: header.indexOf('kategori'),
      jumlah: header.indexOf('jumlah'),
      total: header.indexOf('total') >= 0 ? header.indexOf('total') : header.indexOf('subtotal'),
    };
    const original = new Map();
    names.forEach(n => { const k = normalize(n); if (k && !original.has(k)) original.set(k, String(n).trim()); });
    const wanted = new Set(original.keys());
    const found = new Map();
    let totalPorsi = 0, totalNilai = 0;

    for (let i = hi + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const nama = normalize(r[col.nama]);
      if (!nama || !wanted.has(nama)) continue;
      const kategori = String(r[col.kategori] || '');
      if (!includeOpenFood && normalize(kategori) === 'open food') continue;
      const porsi = toNumber(r[col.jumlah]);
      const nilai = toNumber(r[col.total]);
      const key = nama;
      if (!found.has(key)) {
        found.set(key, { nama: String(r[col.nama]).trim(), kode: String(r[col.kode] || '-'), kategori, porsi: 0, nilai: 0 });
      }
      const item = found.get(key);
      item.porsi += porsi;
      item.nilai += nilai;
      totalPorsi += porsi;
      totalNilai += nilai;
    }

    const items = [...found.values()].sort((a, b) => b.nilai - a.nilai);
    const notFound = [...wanted].filter(n => !found.has(n)).map(n => original.get(n));
    return { items, totalPorsi, totalNilai, notFound };
  }

  function rupiah(n) {
    return 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  return { findHeader, summarize, rupiah, normalize };
});
