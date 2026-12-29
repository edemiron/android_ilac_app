/* Demo kabuğu: tema, telefon çerçevesi, yandaki kumanda, başlangıç */
(function () {
    const K = window.K, P = window.P;
    const el = s => document.querySelector(s);
    const telefon = el('.telefon');

    /* ---------- Tema ---------- */
    const sistemKoyu = window.matchMedia('(prefers-color-scheme: dark)');
    K.temaUygula = () => {
        const a = K.s.ayar, p = K.PALETLER[a.palet] || K.PALETLER.nane;
        const koyu = a.tema === 'koyu' || (a.tema === 'sistem' && sistemKoyu.matches);
        telefon.classList.toggle('koyu', koyu); telefon.classList.toggle('kolay', a.kolay);
        const v = { '--vurgu': koyu ? p.k : p.a, '--vurgu-ustu': koyu ? '#0b1211' : '#ffffff', '--vurgu-yazi': koyu ? p.k : `color-mix(in srgb, ${p.a} 80%, #000)`, '--vurgu-zemin': koyu ? `color-mix(in srgb, ${p.k} 20%, #151f1d)` : `color-mix(in srgb, ${p.a} 11%, #fff)`, '--kutu': p.kutu, '--kutu-kapak': p.kapak, '--kutu-kapak2': p.kapak2, '--kutu-goz': p.goz, '--kutu-yazi2': p.yazi2, '--aldim': p.aldim, '--o': (a.kolay ? 1.2 : 1) * (a.yaziOlcek || 1), '--dokun': a.kolay ? '60px' : '52px' };
        for (const [k, d] of Object.entries(v)) telefon.style.setProperty(k, d);
    };
    sistemKoyu.addEventListener('change', () => { K.temaUygula(); K.ciz(); });

    /* ---------- Durum çubuğu ve tutamaç rengi ---------- */
    K.cerceve = () => {
        const d = el('.durum-cubugu'), t = el('.tutamac'), e = el('.ekran');
        const koyuKat = !!K.alarmDurum || (K.kilitli && !el('.kilit h2'));
        const kutu = e && e.querySelector('.bugun-kutu');
        const kutuda = !K.kilitli && kutu && e.scrollTop < kutu.offsetHeight - 40;
        d.classList.toggle('acik-yazi', koyuKat || !!kutuda);
        d.style.background = koyuKat || K.kilitli ? 'transparent' : kutuda ? 'var(--kutu)' : 'var(--zemin)';
        t.classList.toggle('acik-yazi', koyuKat);
        if (e && !e._dinle) { e._dinle = true; e.addEventListener('scroll', K.cerceve, { passive: true }); }
        el('#ag').innerHTML = P.ikon(K.s.cevrimdisi ? 'bulutkapali' : 'bulut', 16);
        K.perdele();
        kumandaIsaret();
    };

    /* ---------- Ölçek ---------- */
    const olcekle = () => {
        const s = el('.sahne').getBoundingClientRect();
        if (window.innerWidth <= 500) { telefon.style.width = '100%'; telefon.style.height = '100%'; telefon.style.transform = ''; return; }
        telefon.style.width = ''; telefon.style.height = '';
        telefon.style.transform = `scale(${Math.min(1.12, (s.height - 44) / 892, (s.width - 44) / 412)})`;
    };
    window.addEventListener('resize', olcekle);

    /* ---------- Kumanda ---------- */
    const ONCE = { bugun: 'bugun', ilaclar: 'ilaclar', takvim: 'takvim', ekle: 'ekle', bakici: 'bakici', bildirimler: 'bildirimler', eczane: 'eczane', ayarlar: 'ayarlar', seslendirme: 'seslendirme' };
    const git = (ad, p) => () => { if (['bugun', 'ilaclar', 'takvim', 'ayarlar'].includes(ad)) K.sekme(ad); else K.git(ad, p && p()); };
    const ilkIlac = () => ({ id: (K.s.ilaclar[0] || {}).id });
    const ATLAS = [
        ['Bugün', 'bugun', git('bugun')], ['Tam ekran alarm', '_alarm', () => { const s = K.siradaki(); if (s) K.alarmCal(s.dozlar.map(d => d.k)); else K.alarmCal([], { test: true }); }],
        ['Kilit ekranı', '_kilit', () => K.kilitle()], ['Bildirimler', 'bildirimler', git('bildirimler')],
        ['İlaçlarım', 'ilaclar', git('ilaclar')], ['İlacın sayfası', 'ilac', git('ilac', ilkIlac)],
        ['İlaç ekle', 'ekle', git('ekle')], ['Barkod tara', 'barkod', git('barkod')],
        ['Kutuyu fotoğrafla', 'tara', git('tara')], ['E-reçete', 'erecete', git('erecete')],
        ['Kullanma talimatı', 'prospektus', git('prospektus', ilkIlac)], ['İlaç etkileşimi', 'etkilesim', git('etkilesim')],
        ['Takvim, hafta', 'takvim', () => K.eylemler['takvim-ac']('hafta')], ['Takvim, ay', '_ay', () => K.eylemler['takvim-ac']('ay')],
        ['Uyum raporu', '_rapor', () => K.eylemler['takvim-ac']('rapor')], ['Doktor raporu', 'rapor', git('rapor')],
        ['Aile', 'bakici', git('bakici')], ['Annemin kutusu', 'hasta', git('hasta', () => ({ id: (K.s.hastalar[0] || {}).id }))],
        ['Daveti kabul et', 'davet', git('davet')], ['Eczane ve reçeteler', 'eczane', git('eczane')],
        ['Acil durum, SOS', '_sos', () => K.eylemler.sos()], ['Tıbbi kimlik', 'kimlik', git('kimlik')],
        ['Ayarlar', 'ayarlar', git('ayarlar')], ['İzinler ve test alarmı', 'izinler', git('izinler')],
        ['Sesli okuma', 'seslendirme', git('seslendirme')], ['PIN ve güvenlik', 'guvenlik', git('guvenlik')],
        ['Hesap bilgileri', 'hesap', git('hesap')], ['Premium', 'premium', git('premium')],
        ['Karşılama', 'karsilama', git('karsilama')], ['Giriş', 'giris', git('giris')], ['Hesap aç', 'kayit', git('kayit')],
    ];
    const D = (ad, x, ek = '') => `<button class="k ${ek}" data-e="kumanda" data-x="${x}">${ad}</button>`;
    el('.kumanda').innerHTML = `<h1>Demo kumandası</h1><p>Telefonu parmağınızla kullanır gibi kullanın. Buradan zamanı ilerletip ekranlara atlayabilirsiniz.</p>
        <h2>Telefonun saati</h2><div class="saat" data-saat></div><p id="k-sonraki"></p>
        <div class="izgara" style="margin-top:10px">${D('Sonraki alarmı çaldır', 'alarm', 'ana genis')}${D('1 saat ilerlet', 'saat')}${D('Yarın sabaha geç', 'yarin')}${D('Telefonu kilitle', 'kilit')}${D('Elif hatırlatma göndersin', 'elif')}</div>
        <h2>Koşullar</h2><div class="izgara">${D('İnternet yok', 'cevrimdisi')}${D('Bildirim izni kapalı', 'izin')}${D('Sesi kapat', 'sessiz')}${D('Büyük sistem yazısı', 'yazi')}</div>
        <h2>Görünüm</h2><div class="izgara">${D('Koyu tema', 'koyu')}${D('Kolay Mod', 'kolay')}</div><div class="renkler" style="margin-top:12px">${Object.entries(K.PALETLER).map(([id, p]) => `<button class="renk" data-e="kumanda" data-x="palet-${id}" aria-label="${p.ad}" title="${p.ad}" style="background:${p.a}"></button>`).join('')}</div>
        <h2>Baştan başla</h2><div class="izgara">${D('Dolu örnek', 'dolu')}${D('İlk kurulum', 'ilk')}</div>
        <h2>Bütün ekranlar</h2><div class="atlas">${ATLAS.map((a, i) => `<button data-e="atlas" data-x="${i}" data-ad="${a[1]}">${a[0]}</button>`).join('')}</div>
        <div id="k-once"></div><p style="margin-top:22px">Kişiler, ilaçlar ve etkileşimler örnektir, tıbbi tavsiye değildir. Kayıtlar yalnız bu tarayıcıda durur.</p>`;
    K.eylem('atlas', i => { if (K.alarmDurum) K.alarmBitir(); K.kilitli = false; K.kilitCiz(); K.sheetKapat(true); ATLAS[i][2](); el('.kumanda').classList.remove('acik'); });
    K.eylem('kumanda', x => {
        const s = K.s;
        if (x.startsWith('palet-')) { s.ayar.palet = x.slice(6); K.temaUygula(); K.yenile(); return; }
        const kapat = () => { if (K.alarmDurum) K.alarmBitir(); };
        ({
            alarm: () => { kapat(); if (!s.kurulum) { K.snack('Önce karşılamayı tamamlayın.'); return; } K.sheetKapat(true); K.sonrakiAlarma(); },
            saat: () => { kapat(); K.sheetKapat(true); K.ileri(60); },
            yarin: () => { kapat(); K.sheetKapat(true); K.ileri(1440 - K.simdiDk() + 470); if (K.kilitli) K.kilitCiz(); K.snack(`Yeni gün: ${K.tarihYaz(K.bugun())}, ${K.saatYaz(K.simdi())}`); },
            kilit: () => { kapat(); K.kilitle(); },
            elif: () => { kapat(); K.kilitli = false; K.kilitCiz(); K.bakiciHatirlat(); },
            cevrimdisi: () => { s.cevrimdisi = !s.cevrimdisi; K.yenile(); },
            izin: () => { s.izin.bildirim = !s.izin.bildirim; K.yenile(); },
            sessiz: () => { K.sessiz = !K.sessiz; kumandaIsaret(); },
            yazi: () => { s.ayar.yaziOlcek = s.ayar.yaziOlcek > 1 ? 1 : 1.3; K.temaUygula(); K.yenile(); },
            koyu: () => { s.ayar.tema = telefon.classList.contains('koyu') ? 'acik' : 'koyu'; K.temaUygula(); K.yenile(); },
            kolay: () => { s.ayar.kolay = !s.ayar.kolay; K.temaUygula(); K.yenile(); },
            dolu: () => basla('dolu'), ilk: () => basla('ilk'),
        })[x]();
        el('.kumanda').classList.remove('acik');
    });
    const isaret = { cevrimdisi: () => K.s.cevrimdisi, izin: () => !K.s.izin.bildirim, sessiz: () => !!K.sessiz, yazi: () => K.s.ayar.yaziOlcek > 1, koyu: () => telefon.classList.contains('koyu'), kolay: () => K.s.ayar.kolay };
    let sonOnce = '';
    function kumandaIsaret() {
        for (const [x, f] of Object.entries(isaret)) el(`.kumanda [data-x="${x}"]`).setAttribute('aria-pressed', f());
        for (const id of Object.keys(K.PALETLER)) el(`[data-x="palet-${id}"]`).setAttribute('aria-pressed', K.s.ayar.palet === id);
        const ad = K.tepe().ad;
        document.querySelectorAll('.atlas button').forEach(b => b.setAttribute('aria-current', b.dataset.ad === ad));
        const o = ONCE[ad] || '';
        if (o !== sonOnce) { sonOnce = o; el('#k-once').innerHTML = o ? `<h2>Bu ekranın bugünkü hâli</h2><img class="once" src="once/${o}.webp" alt="Uygulamadaki şu anki ekran">` : ''; }
    }
    K.kumandaTik = () => { const s = K.siradaki(), y = !s && K.yarinIlk(); const m = !K.s.kurulum ? 'Karşılama ekranındasınız.' : s ? `Sıradaki alarm ${s.saat}: ${s.dozlar.map(d => d.ilac.ad).join(', ')}` : y ? `Bugün bitti. Sıradaki yarın ${y.saat}.` : 'Planlı doz yok.'; const p = el('#k-sonraki'); if (p.textContent !== m) p.textContent = m; };

    function basla(tur) {
        K.sesAc(); K.alarmSustur(); K.alarmDurum = null; K.alarmCiz.call && (el('#alarm').innerHTML = '');
        K.sifirla(tur); (K.sifirlaninca || []).forEach(f => f()); K.kilitli = false; el('#kilit').innerHTML = ''; K.snackKapat(); K.ustKapat(); K.sonCalma = K.simdiDk();
        K.temaUygula(); K.sekme(tur === 'ilk' && K.ekranlar.karsilama ? 'karsilama' : 'bugun');
    }
    K.basla = basla;

    el('.kumanda-ac').addEventListener('click', () => el('.kumanda').classList.toggle('acik'));
    el('.tutamac').addEventListener('click', () => K.geri());

    /* ---------- Başlat ---------- */
    K.yukle();
    K.sonCalma = K.simdiDk();
    K.temaUygula();
    if (!K.s.kurulum && K.ekranlar.karsilama) K.yigin = [{ ad: 'karsilama', p: {}, kayma: 0 }];
    olcekle();
    K.ciz();
    if (K.s.kurulum && K.s.ayar.pin) K.kilitle();
    if (K.s.calan) K.alarmCal(K.s.calan.filter(k => !(K.s.ertele[k] && K.s.ertele[k].n)));
    K.tik();
    setInterval(K.tik, 500);
    window.addEventListener('pagehide', K.kaydet);
})();
