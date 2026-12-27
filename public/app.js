(function () {
  const $ = id => document.getElementById(id);
  let rows = null;
  let last = null;

  function showErr(msg) {
    const e = $('err');
    e.textContent = msg || '';
    e.classList.toggle('hidden', !msg);
  }

  $('file').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    rows = null;
    $('run').disabled = true;
    $('result').classList.add('hidden');
    showErr('');
    if (!f) return;
    try {
      let wb;
      const isHtml = /\.html?$/i.test(f.name);
      if (isHtml) {
        const text = await f.text();
        wb = XLSX.read(text, { type: 'string' });
      } else {
        const buf = await f.arrayBuffer();
        wb = XLSX.read(buf, { type: 'array' });
      }
      rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null });
      $('fileInfo').textContent = `${f.name} • ${rows.length} baris`;
      $('run').disabled = false;
    } catch (err) {
      showErr('File tidak bisa dibaca: ' + err.message);
    }
  });

  $('run').addEventListener('click', () => {
    if (!rows) return;
    const names = $('names').value.split('\n').map(s => s.trim()).filter(Boolean);
    const res = RekapCore.summarize(rows, names, { includeOpenFood: $('openFood').checked });
    if (res.error) { showErr(res.error); $('result').classList.add('hidden'); return; }
    showErr('');
    last = res;
    const R = RekapCore;
    $('groupLabel').textContent = $('group').value;
    $('sum').textContent = R.rupiah(res.totalNilai);
    $('sumPorsi').textContent = `${res.totalPorsi.toLocaleString('id-ID')} porsi terjual`;

    const list = $('items');
    list.innerHTML = '';
    res.items.forEach(it => {
      const div = document.createElement('div');
      div.className = 'item';
      div.innerHTML = `<div><div class="name"></div><div class="sub"></div></div><div class="val"></div>`;
      div.querySelector('.name').textContent = it.nama;
      div.querySelector('.sub').textContent = `${it.porsi.toLocaleString('id-ID')} porsi • ${it.kategori || '-'} • ${it.kode}`;
      div.querySelector('.val').textContent = R.rupiah(it.nilai);
      list.appendChild(div);
    });
    $('missing').textContent = res.notFound.length
      ? 'Tidak ditemukan di laporan: ' + res.notFound.join(', ')
      : '';
    $('result').classList.remove('hidden');
  });

  $('csv').addEventListener('click', () => {
    if (!last) return;
    const esc = v => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [['Nama', 'Kode', 'Kategori', 'Porsi', 'Total'].map(esc).join(',')];
    last.items.forEach(it => lines.push([it.nama, it.kode, it.kategori, it.porsi, it.nilai].map(esc).join(',')));
    lines.push([`TOTAL ${$('group').value}`, '', '', last.totalPorsi, last.totalNilai].map(esc).join(','));
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rekap-menu.csv';
    a.click();
  });
})();
