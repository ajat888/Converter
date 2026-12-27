(function () {
  const $ = id => document.getElementById(id);
  const R = RekapCore;
  let mode = 'menu';
  let rows = null;
  let menuItems = [];
  let last = null;

  function showErr(msg) {
    $('err').textContent = msg || '';
    $('err').classList.toggle('hidden', !msg);
  }

  function setMode(m) {
    mode = m;
    $('tabMenu').classList.toggle('active', m === 'menu');
    $('tabExp').classList.toggle('active', m === 'exp');
    $('menuForm').classList.toggle('hidden', m !== 'menu');
    $('result').classList.add('hidden');
    showErr('');
    last = null;
    updateRunButton();
  }
  $('tabMenu').addEventListener('click', () => setMode('menu'));
  $('tabExp').addEventListener('click', () => setMode('exp'));

  function updateRunButton() {
    const n = selectedNames().length;
    $('run').disabled = !rows || (mode === 'menu' && n === 0);
    $('selCount').textContent = `${n} dari ${menuItems.length} menu dipilih`;
  }

  function selectedNames() {
    return [...document.querySelectorAll('#menuList input[type=checkbox]:checked')].map(c => c.value);
  }

  function renderMenuList() {
    const q = R.normalize($('search').value);
    const box = $('menuList');
    box.innerHTML = '';
    menuItems
      .filter(it => !q || R.normalize(it.nama).includes(q))
      .forEach(it => {
        const row = document.createElement('label');
        row.className = 'pick';
        row.innerHTML = '<input type="checkbox"><div class="grow"><div class="name"></div><div class="sub"></div></div><div class="val"></div>';
        const cb = row.querySelector('input');
        cb.value = it.nama;
        cb.checked = it.selected === true;
        cb.addEventListener('change', () => { it.selected = cb.checked; updateRunButton(); });
        row.querySelector('.name').textContent = it.nama;
        row.querySelector('.sub').textContent = `${it.porsi.toLocaleString('id-ID')} porsi • ${it.kategori || '-'} • ${it.kode}`;
        row.querySelector('.val').textContent = R.rupiah(it.nilai);
        box.appendChild(row);
      });
    updateRunButton();
  }

  $('search').addEventListener('input', renderMenuList);
  $('selAll').addEventListener('click', () => {
    const q = R.normalize($('search').value);
    menuItems.forEach(it => { if (!q || R.normalize(it.nama).includes(q)) it.selected = true; });
    renderMenuList();
  });
  $('selNone').addEventListener('click', () => {
    menuItems.forEach(it => { it.selected = false; });
    renderMenuList();
  });

  $('file').addEventListener('change', async (ev) => {
    const f = ev.target.files[0];
    rows = null;
    menuItems = [];
    $('run').disabled = true;
    $('result').classList.add('hidden');
    showErr('');
    if (!f) return;
    try {
      let wb;
      if (/\.html?$/i.test(f.name)) {
        wb = XLSX.read(await f.text(), { type: 'string', cellDates: true });
      } else {
        wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
      }
      rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true });
      $('fileInfo').textContent = `${f.name} • ${rows.length} baris`;
      if (mode === 'menu') {
        const l = R.listItems(rows);
        if (l.error) { showErr(l.error); rows = null; return; }
        menuItems = l.items.map(it => ({ ...it, selected: false }));
        renderMenuList();
      }
      updateRunButton();
    } catch (err) {
      showErr('File tidak bisa dibaca: ' + err.message);
    }
  });

  $('run').addEventListener('click', () => {
    if (!rows) return;
    showErr('');
    if (mode === 'menu') runMenu(); else runExp();
  });

  function runMenu() {
    const names = selectedNames();
    const res = R.summarize(rows, names, { includeOpenFood: $('openFood').checked });
    if (res.error) { showErr(res.error); return; }
    last = { type: 'menu', ...res };
    $('groupLabel').textContent = $('group').value.trim() || 'Total menu terpilih';
    $('sum').textContent = R.rupiah(res.totalNilai);
    $('sumSub').textContent = `${res.totalPorsi.toLocaleString('id-ID')} porsi terjual • ${names.length} menu`;
    fillList(res.items.map(it => ({
      name: it.nama,
      sub: `${it.porsi.toLocaleString('id-ID')} porsi • ${it.kategori || '-'} • ${it.kode}`,
      val: R.rupiah(it.nilai),
    })));
    $('missing').textContent = res.notFound.length ? 'Tidak ditemukan di laporan: ' + res.notFound.join(', ') : '';
  }

  function runExp() {
    const res = R.summarizeExpense(rows);
    if (res.error) { showErr(res.error); return; }
    last = { type: 'exp', ...res };
    $('groupLabel').textContent = 'Ringkasan Pengeluaran';
    $('sum').textContent = R.rupiah(res.totalOut);
    const periode = res.periode
      ? ' • ' + res.periode.map(d => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })).join(' – ')
      : '';
    $('sumSub').textContent = `${res.count.toLocaleString('id-ID')} transaksi • pendapatan ${R.rupiah(res.totalIn)}${periode}`;
    fillList(res.items.map(it => ({
      name: it.nama,
      sub: `${it.count} transaksi`,
      val: '- ' + R.rupiah(it.total),
    })));
    $('missing').textContent = '';
  }

  function fillList(data) {
    const list = $('items');
    list.innerHTML = '';
    data.forEach(d => {
      const div = document.createElement('div');
      div.className = 'item';
      div.innerHTML = '<div><div class="name"></div><div class="sub"></div></div><div class="val"></div>';
      div.querySelector('.name').textContent = d.name;
      div.querySelector('.sub').textContent = d.sub;
      div.querySelector('.val').textContent = d.val;
      list.appendChild(div);
    });
    $('result').classList.remove('hidden');
  }

  $('csv').addEventListener('click', () => {
    if (!last) return;
    const esc = v => `"${String(v).replace(/"/g, '""')}"`;
    const lines = [];
    if (last.type === 'menu') {
      lines.push(['Nama', 'Kode', 'Kategori', 'Porsi', 'Total'].map(esc).join(','));
      last.items.forEach(it => lines.push([it.nama, it.kode, it.kategori, it.porsi, it.nilai].map(esc).join(',')));
      lines.push([`TOTAL ${$('groupLabel').textContent}`, '', '', last.totalPorsi, last.totalNilai].map(esc).join(','));
    } else {
      lines.push(['Kategori', 'Jumlah transaksi', 'Total'].map(esc).join(','));
      last.items.forEach(it => lines.push([it.nama, it.count, it.total].map(esc).join(',')));
      lines.push(['TOTAL PENGELUARAN', last.count, last.totalOut].map(esc).join(','));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = last.type === 'menu' ? 'rekap-menu.csv' : 'rekap-pengeluaran.csv';
    a.click();
  });

  $('print').addEventListener('click', () => window.print());
  setMode('menu');
})();
