/* İlaçlarım, ilacın sayfası, kullanma talimatı ve ilaç etkileşimi. Eylem öneki: il- */
(function () {
    const K = window.K, P = window.P, kac = K.kac;

    document.head.insertAdjacentHTML('beforeend', `<style>
.il-ust { flex-wrap: wrap; row-gap: 6px; }
.il-ust .orta { flex: 1 1 150px; }
.il-ust-sag { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: flex-end; padding-top: 4px; }
.cip .il-say { font-weight: 700; color: var(--murekkep2); font-variant-numeric: tabular-nums; }
.cip.secili .il-say { color: var(--vurgu-yazi); }
.il-arama-sil { position: absolute; right: 4px; top: 4px; }
.il-arama .girdi { padding-right: 56px; }
.il-satir { display: flex; align-items: stretch; position: relative; }
.il-satir + .il-satir::before { content: ''; position: absolute; left: 16px; right: 16px; top: 0; height: 1px; background: var(--cizgi); }
.il-satir.secili { background: var(--vurgu-zemin); }
.il-ana { flex: 1; min-width: 0; display: flex; align-items: center; gap: 14px; padding: 14px 4px 14px 16px; text-align: left; }
.il-ana:active { background: var(--yuzey2); }
.il-satir > .ikon-dugme { align-self: center; margin-right: 8px; }
.il-orta { flex: 1; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 5px; justify-items: start; }
.il-orta > * { max-width: 100%; overflow-wrap: anywhere; }
.il-arama .girdi::placeholder { text-overflow: ellipsis; }
.il-ad { font-size: var(--y19); font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
.il-guc { font-size: var(--y17); font-weight: 500; color: var(--murekkep2); overflow-wrap: anywhere; }
.il-sar { flex-wrap: wrap; }
.il-sar > * { flex: 1 1 calc(140px * var(--o)); }
.il-saat { display: flex; align-items: center; gap: 6px; color: var(--murekkep2); font-size: var(--y15); }
.il-stok { font-size: var(--y15); color: var(--murekkep2); line-height: 1.3; }
.il-stok.az { color: var(--uyari); font-weight: 700; }
.il-satir.pasif .hap { opacity: 0.5; }
.il-satir.pasif .il-ad { color: var(--murekkep2); }
.il-etk { display: flex; flex-wrap: wrap; gap: 6px; }
.il-orta .blister, .il-orta .sise { max-width: 100%; }
.il-secbar { position: sticky; bottom: -8px; margin: 14px 16px 0; padding: 8px; gap: 8px; border-radius: 18px; background: var(--yuzey); border: 1px solid var(--cizgi); z-index: 5; }
.il-hero { display: grid; justify-items: center; text-align: center; gap: 8px; padding: 0 20px 18px; }
.il-hero h1 { font-size: var(--y30); line-height: 1.15; font-weight: 700; text-wrap: balance; overflow-wrap: anywhere; }
.il-hero .il-g { font-size: var(--y19); color: var(--murekkep2); margin-top: -4px; }
.il-bl { display: grid; justify-items: start; gap: 12px; }
.il-bl-yazi { font-size: var(--y19); font-weight: 700; line-height: 1.3; }
.il-gunler { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
.il-gunler .hk { font-size: calc(15px * min(var(--o), 1.15)); }
.il-anahtar { display: flex; flex-wrap: wrap; gap: 8px 16px; padding: 12px 4px 0; font-size: var(--y14); color: var(--murekkep2); }
.il-anahtar span { display: flex; align-items: center; gap: 6px; }
.il-anahtar .hk { width: 22px; border-radius: 6px; font-size: 12px; font-style: normal; }
.il-esatir { display: flex; align-items: center; position: relative; }
.il-esatir + .il-esatir::before { content: ''; position: absolute; left: 16px; right: 16px; top: 0; height: 1px; background: var(--cizgi); }
.il-esatir > .satir { flex: 1; width: auto; min-width: 0; }
.il-esatir > .ikon-dugme { margin-right: 8px; }
.il-bulgu + .il-bulgu::before { content: ''; position: absolute; left: 16px; right: 16px; top: 0; height: 1px; background: var(--cizgi); }
.il-bulgu { display: grid; gap: 8px; justify-items: start; }
.il-bulgu .ad { font-size: var(--y19); font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
.il-bulgu p { font-size: var(--y17); line-height: 1.5; }
.il-bulgu .il-ne { color: var(--murekkep2); }
.il-kc { display: flex; flex-wrap: wrap; gap: 8px; }
.il-kc { min-width: 0; }
.il-kc span { max-width: 100%; min-width: 0; overflow-wrap: anywhere; }
.il-kc span > :first-child { flex: none; }
.il-bulgu, .ekran .serit .orta { min-width: 0; overflow-wrap: anywhere; }
.il-kc span { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px 4px 6px; border-radius: 12px; background: var(--yuzey2); font-size: var(--y15); font-weight: 600; }
.il-don { width: 44px; height: 44px; border-radius: 50%; border: 4px solid var(--yuzey2); border-top-color: var(--vurgu); animation: il-don 0.9s linear infinite; }
@keyframes il-don { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .il-don { animation: none; } }
.pr-metin { padding: 4px 20px 0; }
.pr-bolum + .pr-bolum { border-top: 1px solid var(--cizgi); margin-top: 20px; padding-top: 20px; }
.pr-bolum h2 { font-size: var(--y19); line-height: 1.25; font-weight: 700; margin-bottom: 8px; }
.pr-bolum p { font-size: var(--y17); line-height: 1.6; }
.pr-bolum .dugme { margin-top: 12px; }
.il-sayi-giris { display: grid; gap: 4px; padding: 0 22px; }
.il-sayi-giris .alan { margin-bottom: 12px; }
.il-sayi-giris .girdi { font-size: var(--y30); font-weight: 700; text-align: center; font-variant-numeric: tabular-nums; }
</style>`);

    /* ---------- Ortak yardımcılar ---------- */
    const kat = K.kat;
    const kelimeler = s => kat(s).split(/\s+/).filter(Boolean);
    const birim = i => K.BIRIM[i.form] || 'doz';
    const adGuc = i => (i.guc ? `${i.ad} ${i.guc}` : i.ad);
    const dilimAd = saat => K.DILIMLER.find(d => d.id === K.dilim(saat)).ad;
    /* Seçilmemiş (any_time) talimat izin gibi okunmasın: "talimat seçilmedi" yazılır */
    const talimat = i => (i.talimat && i.talimat !== 'any_time' && K.TALIMAT[i.talimat] ? K.TALIMAT[i.talimat].toLocaleLowerCase('tr') : 'talimat seçilmedi');
    const gunde = i => (i.saatler.length ? `günde ${i.saatler.length} kez` : 'saat eklenmemiş');
    const liste = adlar => (adlar.length > 1 ? `${adlar.slice(0, -1).join(', ')} ve ${adlar[adlar.length - 1]}` : adlar[0] || '');
    const sade = (ikon, yazi, sinif = '') => `<span class="etiket ${sinif}">${P.ikon(ikon, 14)}${kac(yazi)}</span>`;
    const sktBilgi = i => {
        if (!i.skt) return null;
        const gun = Math.round((K.tarihten(i.skt) - K.tarihten(K.bugun())) / 86400000);
        return { gun, durum: gun < 0 ? 'doldu' : gun <= 30 ? 'yakin' : 'uygun' };
    };
    const sktYaz = s => `${K.tarihYaz(s, false)} ${K.tarihten(s).getFullYear()}`;
    const takvimYazi = i => {
        const t = i.takvim || { tur: 'hergun' };
        let y = 'Her gün';
        if (t.tur === 'gunler') y = `Haftanın ${[1, 2, 3, 4, 5, 6, 0].filter(g => t.gunler.includes(g)).map(g => K.GUNKISA[g]).join(', ')} günleri`;
        else if (t.tur === 'aralik') y = `${t.aralik} günde bir`;
        else if (t.tur === 'kur') y = `${t.al} gün kullanılır, ${t.ara} gün ara verilir`;
        return i.bitis ? `${y}, ${K.tarihYaz(i.bitis, false)} tarihine kadar` : y;
    };
    const etiketler = i => {
        const e = [];
        if (!i.aktif) e.push(sade('duraklat', 'Duraklatıldı'));
        if (K.stokAz(i)) e.push(sade('uyari', 'Stok azalıyor', 'gecikti'));
        if (i.kritik) e.push(sade('kalp', 'Hayati ilaç'));
        const s = sktBilgi(i);
        if (s && s.durum === 'doldu') e.push(sade('uyari', 'Son kullanma tarihi geçti', 'gecikti'));
        else if (s && s.durum === 'yakin') e.push(sade('takvim', 'Tarihi yaklaşıyor', 'gecikti'));
        return e.length ? `<span class="il-etk">${e.join('')}</span>` : '';
    };
    const satirMenu = (ikon, ad, alt, e, x, tehlike) => P.satir({ ikon, ad, alt, e, x, tehlike, ok: false });

    /* Silme ve geri alma: ilaç, geçmişi ve erteleri birlikte gider, birlikte döner */
    const sil = idler => {
        const snap = { ilaclar: [], kayit: {}, ertele: {} };
        K.s.ilaclar.forEach((i, idx) => { if (idler.includes(i.id)) snap.ilaclar.push({ i, idx }); });
        for (const k of Object.keys(K.s.kayit)) if (idler.includes(k.split('|')[0])) { snap.kayit[k] = K.s.kayit[k]; delete K.s.kayit[k]; }
        for (const k of Object.keys(K.s.ertele)) if (idler.includes(k.split('|')[0])) { snap.ertele[k] = K.s.ertele[k]; delete K.s.ertele[k]; }
        K.s.ilaclar = K.s.ilaclar.filter(i => !idler.includes(i.id));
        return snap;
    };
    const geriYukle = snap => {
        snap.ilaclar.forEach(({ i, idx }) => K.s.ilaclar.splice(Math.min(idx, K.s.ilaclar.length), 0, i));
        Object.assign(K.s.kayit, snap.kayit);
        Object.assign(K.s.ertele, snap.ertele);
    };
    const silOnay = async idler => {
        const ilaclar = idler.map(K.ilac).filter(Boolean);
        if (!ilaclar.length) return;
        const n = ilaclar.length, adlar = ilaclar.map(i => i.ad);
        const ozet = adlar.slice(0, 3).join(', ') + (n > 3 ? ` ve ${n - 3} ilaç daha` : '');
        const ok = await K.onay({
            baslik: n === 1 ? `${adlar[0]} silinsin mi?` : `${n} ilaç silinsin mi?`,
            metin: `${n === 1 ? 'Bu ilaç' : ozet} silinecek. Doz geçmişi de silinir ve alarmları durur. Silince 10 saniye içinde geri alabilirsiniz.`,
            evet: n === 1 ? 'Evet, ilacı sil' : `Evet, ${n} ilacı sil`, hayir: 'Vazgeç', yikici: true,
        });
        if (!ok) return;
        const snap = sil(ilaclar.map(i => i.id));
        secimModu = false; secili.clear();
        K.kaydet();
        if (K.tepe().ad === 'ilac') K.geri(); else K.ciz();
        K.snack(n === 1 ? `${adlar[0]} silindi` : `${n} ilaç silindi`, { eylem: 'Geri al', sure: 10, fn: () => { geriYukle(snap); K.yenile(); K.snack('Geri alındı. İlaç ve geçmişi yerine geldi.'); } });
    };
    const durdur = id => {
        const i = K.ilac(id); if (!i) return;
        K.sheetKapat(true);
        const onceki = { aktif: i.aktif, ertele: {} };
        if (i.aktif) for (const k of Object.keys(K.s.ertele)) if (k.split('|')[0] === id) { onceki.ertele[k] = K.s.ertele[k]; delete K.s.ertele[k]; }
        i.aktif = !i.aktif;
        K.yenile();
        K.snack(i.aktif ? `Tedavi sürüyor: ${i.ad}. Alarmlar çalacak.` : `${i.ad} duraklatıldı. Alarmlar durdu, kayıtlar kaldı.`, {
            eylem: 'Geri al', sure: 10,
            fn: () => { const x = K.ilac(id); if (!x) return; x.aktif = onceki.aktif; Object.assign(K.s.ertele, onceki.ertele); K.yenile(); K.snack('Geri alındı.'); },
        });
    };

    /* ======================================================================
       İlaçlarım
       ====================================================================== */
    let ara = '', suz = 'tumu', secimModu = false;
    const secili = new Set();

    const suzOk = i => (suz === 'tumu' ? true : suz === 'kullanilan' ? i.aktif : suz === 'duraklatilan' ? !i.aktif : K.stokAz(i));
    const gorunen = () => { const t = kelimeler(ara); return K.s.ilaclar.filter(i => suzOk(i) && t.every(x => kat(`${i.ad} ${i.etken} ${i.guc}`).includes(x))); };
    const kirp = () => { const g = new Set(gorunen().map(i => i.id)); [...secili].forEach(id => { if (!g.has(id)) secili.delete(id); }); };

    const ilacSatiri = i => {
        const sec = secimModu && secili.has(i.id);
        const t = kelimeler(ara);
        const etkenGoster = t.length && !t.every(x => kat(`${i.ad} ${i.guc}`).includes(x)) && i.etken;
        const az = K.stokAz(i);
        return `<div class="il-satir ${i.aktif ? '' : 'pasif'} ${sec ? 'secili' : ''}">
            <button class="il-ana" data-e="il-ac" data-x="${kac(i.id)}" ${secimModu ? `role="checkbox" aria-checked="${sec}"` : ''}>
                ${secimModu ? P.goz(sec ? 'dolu' : 'bos', 28) : ''}${P.hapKutu(i, 76)}
                <span class="il-orta">
                    <span class="il-ad">${kac(i.ad)}${i.guc ? ` <span class="il-guc">${kac(i.guc)}</span>` : ''}</span>
                    ${etkenGoster ? `<span class="il-stok">Etken madde: ${kac(i.etken)}</span>` : ''}
                    <span class="il-saat">${P.ikon('saat', 16)}<span class="sayi">${i.saatler.length ? kac(i.saatler.join(', ')) : 'Saat eklenmemiş'}</span></span>
                    ${etiketler(i)}
                    ${i.stokAcik ? P.blister(i) : ''}
                    <span class="il-stok ${az ? 'az' : ''}">${kac(P.stokYazi(i))}</span>
                </span>
            </button>
            ${secimModu ? '' : `<button class="ikon-dugme sade" data-e="il-menu" data-x="${kac(i.id)}" aria-label="${kac(i.ad)} seçenekleri">${P.ikon('noktalar')}</button>`}
        </div>`;
    };

    K.ekran('ilaclar', {
        sekme: 'ilaclar',
        ciz() {
            const hepsi = K.s.ilaclar;
            if (!hepsi.length) {
                const ornek = [['tablet', '#ffffff', '#c7d0d6'], ['kapsul', '#ef5b5b', '#ffffff'], ['oval', '#ffd76a', '#d9a520']].map(([form, renk, renk2]) => P.hap({ form, renk, renk2 }, 64)).join('');
                return `${P.ust('İlaçlarım', { geri: false, alt: 'Henüz ilaç yok' })}${P.bos('İlk ilacınızı ekleyin', 'Adını ve saatini girin. Saati gelince telefonunuz çalar, aldığınızda işaretlersiniz.', P.dugme('İlaç ekle', { e: 'git', x: 'ekle', ikon: 'arti' }), `<div style="display:flex;gap:6px">${ornek}</div>`)}`;
            }
            const say = { kullanilan: hepsi.filter(i => i.aktif).length, duraklatilan: hepsi.filter(i => !i.aktif).length, az: hepsi.filter(K.stokAz).length };
            const gor = gorunen();
            const hepsiSecili = gor.length > 0 && gor.every(i => secili.has(i.id));
            const ust = secimModu
                ? `<header class="ust il-ust"><div class="orta"><h1>${secili.size ? `${secili.size} seçildi` : 'İlaç seçin'}</h1></div><div class="il-ust-sag">${P.dugme(hepsiSecili ? 'Seçimi kaldır' : 'Tümünü seç', { tur: 'ikincil', sinif: 'kucuk', e: 'il-sec-tumu' })}</div></header>`
                : `<header class="ust il-ust"><div class="orta"><h1>İlaçlarım</h1><p class="alt-yazi">${hepsi.length} kayıtlı ilaç</p></div><div class="il-ust-sag">${P.dugme('Seç', { tur: 'ikincil', sinif: 'kucuk', e: 'il-sec-ac' })}</div></header>`;
            const arama = `<div class="arama il-arama">${P.ikon('arama')}<input id="il-ara" class="girdi" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="İlaç ara" aria-label="İlaç adı ya da etken madde ara" value="${kac(ara)}" data-g="il-ara-g">${ara ? `<button class="ikon-dugme sade il-arama-sil" data-e="il-ara-temizle" aria-label="Aramayı temizle">${P.ikon('kapat')}</button>` : ''}</div>`;
            /* Süzgeç: tek yatay satır. Hiçbiri seçili değilse hepsi görünür; seçiliye yeniden dokunmak kaldırır */
            const cipler = `<div class="yatay" role="group" aria-label="Süzgeç">${[['kullanilan', 'Devam eden'], ['duraklatilan', 'Duraklatılan'], ['az', 'Stoku azalan']].map(([x, ad]) => `<button class="cip ${suz === x ? 'secili' : ''}" aria-pressed="${suz === x}" data-e="il-suz" data-x="${x}">${P.goz(suz === x ? 'dolu' : 'bos')}<span>${ad}</span><b class="il-say">${say[x]}</b></button>`).join('')}</div>`;
            let govde;
            if (!gor.length) {
                const arar = kat(ara);
                const [b, m] = arar ? ['İlaç bulunamadı', `"${ara.trim()}" ile eşleşen ilaç yok. Adın bir kısmını ya da etken maddeyi deneyin.`]
                    : suz === 'kullanilan' ? ['Devam eden ilaç yok', 'Bütün ilaçlarınız duraklatılmış.']
                    : suz === 'duraklatilan' ? ['Duraklatılan ilaç yok', 'Duraklattığınız bir ilaç bulunmuyor.']
                    : ['Stoku azalan ilaç yok', 'Bütün ilaçlarınızın stoku yeterli.'];
                govde = P.bos(b, m, P.dugme('Tüm ilaçları göster', { tur: 'ikincil', e: 'il-tum-goster' }));
            } else if (suz === 'tumu' && gor.some(i => i.aktif) && gor.some(i => !i.aktif)) {
                const a = gor.filter(i => i.aktif), d = gor.filter(i => !i.aktif);
                govde = `${P.bolum('Devam eden')}<div class="grup">${a.map(ilacSatiri).join('')}</div>${P.bolum('Duraklatılan')}<div class="grup">${d.map(ilacSatiri).join('')}</div>`;
            } else govde = `<div style="height:8px"></div><div class="grup">${gor.map(ilacSatiri).join('')}</div>`;
            const secBar = secimModu ? `<div class="il-secbar dugmeler">${P.dugme('Vazgeç', { tur: 'ikincil', e: 'il-sec-kapat' })}${P.dugme(secili.size ? `${secili.size} ilacı sil` : 'İlaç seçin', { tur: 'tehlike-cizgi', e: 'il-toplu-sil', kapali: !secili.size, ikon: 'cop' })}</div>` : '';
            return `${ust}${arama}${cipler}${govde}${secBar}`;
        },
        geri() { if (secimModu) { secimModu = false; secili.clear(); K.ciz(); return false; } },
        kapandi() { secimModu = false; secili.clear(); },
    });

    K.eylem({
        'il-ara-g': v => { ara = v; kirp(); K.ciz(); },
        'il-ara-temizle': () => { ara = ''; K.ciz(); const h = document.getElementById('il-ara'); if (h) h.focus(); },
        'il-suz': x => { suz = suz === x ? 'tumu' : x; kirp(); K.ciz(); },
        'il-tum-goster': () => { ara = ''; suz = 'tumu'; K.ciz(); },
        'il-sec-ac': () => { secimModu = true; secili.clear(); K.ciz(); },
        'il-sec-kapat': () => { secimModu = false; secili.clear(); K.ciz(); },
        'il-sec-tumu': () => { const g = gorunen(); if (g.every(i => secili.has(i.id))) secili.clear(); else g.forEach(i => secili.add(i.id)); K.ciz(); },
        'il-ac': id => {
            if (!secimModu) { K.git('ilac', { id }); return; }
            if (secili.has(id)) secili.delete(id); else secili.add(id);
            K.ciz();
        },
        'il-toplu-sil': () => silOnay([...secili]),
        'il-menu': id => {
            const i = K.ilac(id); if (!i) return;
            K.snackKapat();
            K.sheet({
                baslik: i.ad,
                icerik: `<p>${kac(K.dozYaz(i))}, ${kac(gunde(i))}</p>${P.grup([
                    satirMenu('kalem', 'Düzenle', 'Ad, doz, saat ve takvimi değiştirin', 'il-duzenle', id),
                    satirMenu(i.aktif ? 'duraklat' : 'oynat', i.aktif ? 'Tedaviyi duraklat' : 'Tedaviye devam et', i.aktif ? 'Alarmlar durur, kayıtlar kalır' : 'Alarmlar yeniden çalar', 'il-durdur', id),
                ])}${P.grup([satirMenu('cop', 'İlacı sil', 'Önce onay istenir, sonra geri alabilirsiniz', 'il-sil', id, true)])}<div style="height:8px"></div>`,
            });
        },
        'il-duzenle': id => K.git('ekle', { id }),
        'il-durdur': durdur,
        'il-sil': id => silOnay([id]),
    });

    /* ======================================================================
       İlacın sayfası
       ====================================================================== */
    /* Son 28 günün her günü için tek durum: kaçtı > atlandı > alındı */
    const gunVerisi = i => {
        const b = K.bugun(), bas = K.gunEkle(b, -27), m = {};
        for (const [k, r] of Object.entries(K.s.kayit)) { const [id, t] = k.split('|'); if (id === i.id && t >= bas && t < b) (m[t] = m[t] || []).push(r.d); }
        for (const d of K.dozlar(b)) if (d.ilac.id === i.id) (m[b] = m[b] || []).push(d.durum);
        const o = { gunler: [], alindi: 0, toplam: 0 };
        for (let n = 0; n < 28; n++) {
            const t = K.gunEkle(bas, n), l = m[t] || [];
            const say = x => l.filter(d => d === x).length;
            const acik = l.filter(d => !['alindi', 'atlandi', 'kacti'].includes(d)).length;
            let durum = 'yok';
            if (l.length) durum = say('kacti') ? 'kacti' : say('atlandi') ? 'atlandi' : acik ? 'bekliyor' : 'alindi';
            const bitmis = l.length - acik;
            o.toplam += bitmis; o.alindi += say('alindi');
            o.gunler.push({ t, durum, n: l.length, alindi: say('alindi'), kacti: say('kacti'), atlandi: say('atlandi') });
        }
        return o;
    };
    const HKI = { alindi: P.ikon('tik', 18), kacti: '!', atlandi: '–' };

    function stokBolumu(i) {
        if (!i.stokAcik) {
            return `${P.bolum('Stok')}${P.grup([P.satir({ ikon: 'kutu', ad: 'Stok takibi kapalı', alt: `Kaç ${birim(i)} kaldığını izlemek için açın`, e: 'il-stok-ac', x: i.id, ok: false, sag: 'Aç' })])}`;
        }
        const az = K.stokAz(i), g = K.stokGun(i);
        return `${P.bolum('Stok', az ? sade('uyari', 'Azalıyor', 'gecikti') : '')}<div class="grup"><div class="satir-ek"><div class="il-bl">
            ${P.blister(i, true)}
            <div class="il-bl-yazi">${kac(P.stokYazi(i))}</div>
            ${i.aktif ? '' : `<p class="ikincil-yazi">Tedavi duraklatıldığı için gün sayılmıyor.</p>`}
        </div></div></div>
        <div class="ic dugmeler il-sar" style="padding-top:12px">${P.dugme('Yeni kutu aldım', { tur: az ? 'ana' : 'ikincil', e: 'il-stok-yeni', x: i.id, ikon: 'arti' })}${P.dugme('Sayıyı düzelt', { tur: 'ikincil', e: 'il-sayi', x: i.id, ikon: 'kalem' })}</div>
        <p class="ikincil-yazi" style="margin:10px 20px 0">Yeni kutu, stoğa ${K.sayiYaz(i.kutuAdet)} ${birim(i)} ekler. Kalan sayı ${K.sayiYaz(i.esik)} ya da altına inince sizi uyarırız.</p>`;
    }

    function gunBolumu(i) {
        const v = gunVerisi(i), b = K.bugun();
        const y = v.toplam ? Math.round((v.alindi / v.toplam) * 100) : null;
        const hucre = g => `<button class="hk ${g.durum} ${g.t === b ? 'dis' : ''}" data-e="il-gun" data-x="${g.t}" aria-label="${kac(K.tarihYaz(g.t))}: ${g.n ? `${g.n} doz, ${g.alindi} alındı${g.kacti ? `, ${g.kacti} kaçtı` : ''}${g.atlandi ? `, ${g.atlandi} atlandı` : ''}` : 'doz yok'}">${HKI[g.durum] || ''}</button>`;
        const ad = [['alindi', 'alındı', P.ikon('tik', 13)], ['kacti', 'kaçtı', '!'], ['atlandi', 'atlandı', '–'], ['bekliyor', 'bekliyor', '']];
        return `${P.bolum('Son 28 gün', y == null ? '' : `<span class="sayi">%${y} alındı</span>`, y == null ? '' : `${v.toplam} dozdan ${v.alindi} tanesi alındı. Her kare bir gündür, en eski gün solda üsttedir.`)}
        <div class="ic">${v.toplam || v.gunler.some(g => g.durum !== 'yok') ? `<div class="il-gunler">${v.gunler.map(hucre).join('')}</div><div class="il-anahtar">${ad.map(([c, t, im]) => `<span><i class="hk ${c}">${im}</i>${t}</span>`).join('')}</div>` : `<p class="ikincil-yazi">Son 28 günde bu ilaç için kayıt yok.</p>`}</div>`;
    }

    K.ekran('ilac', {
        canli: true,
        ciz(p) {
            const i = K.ilac(p.id);
            if (!i) return `${P.ust('İlaç', { alt: '' })}${P.bos('İlaç bulunamadı', 'Bu ilaç silinmiş olabilir.', P.dugme('Geri dön', { tur: 'ikincil', e: 'geri' }))}`;
            const b = K.bugun();
            const bugunDoz = K.dozlar(b).filter(d => d.ilac.id === i.id);
            const son = K.sonAlinis(i.id);
            const skt = sktBilgi(i);
            const ust = `<header class="ust"><button class="ikon-dugme" data-e="geri" aria-label="Geri">${P.ikon('geri')}</button><div class="orta"></div>${P.dugme('Düzenle', { tur: 'ikincil', sinif: 'kucuk', e: 'il-duzenle', x: i.id, ikon: 'kalem' })}</header>`;
            const etk = etiketler(i);
            const hero = `<section class="il-hero">${P.hapKutu(i, 136)}<h1>${kac(i.ad)}</h1>${i.guc ? `<div class="il-g">${kac(i.guc)}</div>` : ''}${etk ? `<div style="display:flex;justify-content:center">${etk}</div>` : ''}</section>`;
            const bilgi = P.grup([
                P.satir({ ikon: 'hap', ad: 'Nasıl alınır', alt: `${K.adetYaz(i.adet)} ${birim(i)}, ${talimat(i)}, ${gunde(i)}` }),
                P.satir({ ikon: 'tik', ad: 'Son alınış', alt: son || 'Henüz alınmadı' }),
            ]);
            const bugunB = !i.aktif
                ? `${P.bolum('Bugün')}${P.grup([P.satir({ ikon: 'duraklat', ad: 'Tedavi duraklatıldı', alt: 'Bugün alarm çalmaz, doz beklenmez.' })])}`
                : bugunDoz.length
                    ? `${P.bolum('Bugün', `<span class="sayi">${bugunDoz.filter(d => d.durum === 'alindi').length} / ${bugunDoz.length} alındı</span>`)}${P.grup(bugunDoz.map(d => P.satir({ on: P.goz(d.durum, 28), ad: d.saat, alt: `${dilimAd(d.saat)}, ${K.adetYaz(i.adet)} ${birim(i)}`, sag: P.durumEtiketi(d.durum, P.dozDurumYazi(d)), e: 'doz', x: d.k, ok: false })))}`
                    : `${P.bolum('Bugün')}${P.grup([P.satir({ ikon: 'takvim', ad: 'Bugün planlı doz yok', alt: takvimYazi(i) })])}`;
            const saatB = `${P.bolum('Saatler', '', i.aktif ? 'Saati değiştirmeden önce doktorunuza ya da eczacınıza sorun.' : 'Tedavi duraklatıldı, alarmlar çalmıyor.')}${P.grup([
                ...i.saatler.map(s => P.satir({ ikon: 'saat', ad: s, alt: i.aktif ? `${dilimAd(s)}, alarm çalar` : `${dilimAd(s)}, alarm kapalı`, sag: 'Değiştir', e: 'il-saat', x: `${i.id}|${s}`, ok: false })),
                i.saatler.length ? '' : P.satir({ ikon: 'saat', ad: 'Saat eklenmemiş', alt: 'Düzenle ile bir saat ekleyin.', e: 'il-duzenle', x: i.id, ok: false }),
                P.satir({ ikon: 'takvim', ad: 'Takvim', alt: takvimYazi(i) }),
            ])}`;
            const ayarB = `${P.bolum('Ayrıntılar')}${P.grup([
                P.anahtar({ ikon: 'kalp', ad: 'Hayati ilaç', alt: 'Alarm sesi en az %80 olur ve alarm ısrarla çalar', acik: i.kritik, e: 'il-kritik', x: i.id }),
                P.satir({ ikon: 'takvim', ad: 'Son kullanma tarihi', alt: i.skt ? sktYaz(i.skt) : 'Girilmemiş', sag: skt && skt.durum === 'doldu' ? sade('uyari', 'Geçti', 'gecikti') : skt && skt.durum === 'yakin' ? sade('uyari', `${skt.gun} gün kaldı`, 'gecikti') : '', e: 'il-duzenle', x: i.id }),
            ])}`;
            const baglanti = `${P.bolum('Bilgi')}${P.grup([
                P.satir({ ikon: 'belge', ad: 'Kullanma talimatı', alt: 'Ne için, nasıl kullanılır, saklama', e: 'prospektus-ac', x: i.id }),
                P.satir({ ikon: 'etkilesim', ad: 'İlaç etkileşimi', alt: 'Bu ilacı başka ilaçlarla birlikte kontrol edin', e: 'il-etk-ilac', x: i.id }),
            ])}`;
            const islem = `<div style="height:20px"></div>${P.grup([
                P.satir({ ikon: i.aktif ? 'duraklat' : 'oynat', ad: i.aktif ? 'Tedaviyi duraklat' : 'Tedaviye devam et', alt: i.aktif ? 'Alarmlar durur, kayıtlar kalır' : 'Alarmlar yeniden çalar', e: 'il-durdur', x: i.id, ok: false }),
                P.satir({ ikon: 'cop', ad: 'İlacı sil', alt: 'Önce onay istenir, sonra geri alabilirsiniz', e: 'il-sil', x: i.id, tehlike: true, ok: false }),
            ])}<div style="height:16px"></div>`;
            return `${ust}${hero}${bilgi}${bugunB}${stokBolumu(i)}${saatB}${gunBolumu(i)}${ayarB}${baglanti}${islem}`;
        },
    });

    K.eylem({
        'il-kritik': id => {
            const i = K.ilac(id); if (!i) return;
            i.kritik = !i.kritik; K.yenile();
            K.snack(i.kritik ? `${i.ad} hayati ilaç olarak işaretlendi.` : `${i.ad} artık hayati ilaç değil.`);
        },
        'il-gun': t => {
            const p = K.tepe().p, i = K.ilac(p.id); if (!i) return;
            const g = gunVerisi(i).gunler.find(x => x.t === t); if (!g) return;
            K.snack(g.n ? `${K.tarihYaz(t)}: ${g.n} dozdan ${g.alindi} tanesi alındı${g.kacti ? `, ${g.kacti} kaçtı` : ''}${g.atlandi ? `, ${g.atlandi} atlandı` : ''}` : `${K.tarihYaz(t)}: doz yok`);
        },
        'il-etk-ilac': id => K.git('etkilesim', { on: id }),
        /* Stok takibi, kullanıcı sayıyı onaylayınca açılır; Vazgeç'te ilaç olduğu gibi kalır */
        'il-stok-ac': id => { K.snackKapat(); K.eylemler['il-sayi'](id, true); },
        'il-stok-yeni': id => {
            const i = K.ilac(id); if (!i) return;
            const once = i.stok; i.stok = Math.round((i.stok + i.kutuAdet) * 100) / 100; K.yenile();
            K.snack(`${K.sayiYaz(i.kutuAdet)} ${birim(i)} eklendi, şimdi ${K.sayiYaz(i.stok)} ${birim(i)} var.`, { eylem: 'Geri al', sure: 10, fn: () => { const x = K.ilac(id); if (x) { x.stok = once; K.yenile(); K.snack('Geri alındı.'); } } });
        },
        'il-saat': async x => {
            const [id, saat] = x.split('|'), i = K.ilac(id); if (!i) return;
            K.snackKapat();
            const yeni = await K.saatSor(`${i.ad} saati`, saat, 'Değiştirmeden önce doktorunuza ya da eczacınıza sorun.');
            if (!yeni || yeni === saat) return;
            if (i.saatler.includes(yeni)) { K.snack(`${yeni} saati zaten ekli.`); return; }
            const b = K.bugun(), eskiK = `${id}|${b}|${saat}`;
            const acikBugun = i.aktif && K.gunUyar(i, b) && !K.s.kayit[eskiK];
            if (acikBugun && K.saatDk(yeni) < K.simdiDk()) {
                const ok = await K.onay({ baslik: 'Bu saat bugün için geçmiş', metin: `Bugünkü ${saat} dozu gecikmiş görünür. Alarm yarından itibaren ${yeni} saatinde çalar.`, evet: 'Saati değiştir', hayir: 'Vazgeç' });
                if (!ok) return;
            }
            const onceki = [...i.saatler];
            i.saatler = i.saatler.map(s => (s === saat ? yeni : s)).sort();
            /* Bugün alınmış ya da ertelenmiş doz yeni saate taşınır: aynı doz ikinci kez beklenmez */
            K.saatTasi(id, onceki, i.saatler);
            K.sonCalma = K.simdiDk();
            K.yenile();
            K.snack(`${i.ad} saati ${yeni} oldu. Alarm yeni saatte çalacak.`, {
                eylem: 'Geri al', sure: 10,
                fn: () => {
                    const q = K.ilac(id); if (!q) return;
                    const simdiki = [...q.saatler];
                    q.saatler = [...onceki];
                    K.saatTasi(id, simdiki, q.saatler);
                    K.sonCalma = K.simdiDk(); K.yenile(); K.snack(`Saat ${saat} olarak geri alındı.`);
                },
            });
        },
    });

    /* Sayıyı düzelt */
    const SY = { id: null, v: '', hata: '', ac: false };
    const sayiIcerik = () => {
        const i = K.ilac(SY.id); if (!i) return '';
        return `<p>${SY.ac ? 'Kutudaki kalan sayıyı yazın. Yarım için 12,5 gibi yazın.' : 'Kutuyu sayın ve gerçek sayıyı yazın.'}</p><div class="il-sayi-giris">${P.alan(`Kalan ${birim(i)}`, 'il-sayi-gir', SY.v, { g: 'il-sayi-g', kip: 'decimal', enCok: 7, hata: SY.hata, enter: 'il-sayi-tamam' })}<div class="dugmeler">${P.dugme('Bir azalt', { tur: 'ikincil', e: 'il-sayi-art', x: '-1', ikon: 'eksi' })}${P.dugme('Bir artır', { tur: 'ikincil', e: 'il-sayi-art', x: '1', ikon: 'arti' })}</div></div><div style="height:6px"></div>`;
    };
    /* "12,5" ve "12.5" geçerli (yarım tablet); başka karakter sessizce silinmez, hata yazılır */
    const sayiOku = v => { const t = String(v).trim(); return /^\d{1,4}([.,]\d{1,2})?$/.test(t) ? Math.round(parseFloat(t.replace(',', '.')) * 100) / 100 : null; };
    K.eylem({
        'il-sayi': (id, ac) => {
            const i = K.ilac(id); if (!i) return;
            SY.id = id; SY.ac = ac === true; SY.v = SY.ac ? '' : K.sayiYaz(i.stok); SY.hata = ''; K.snackKapat();
            K.sheet({ baslik: SY.ac ? 'Stok takibini açın' : 'Kalan sayıyı düzeltin', icerik: sayiIcerik, alt: `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme(SY.ac ? 'Takibi aç' : 'Sayıyı güncelle', { e: 'il-sayi-tamam' })}` });
        },
        'il-sayi-g': v => { SY.v = v; SY.hata = ''; },
        'il-sayi-art': x => { const n = Math.max(0, Math.min(9999, (sayiOku(SY.v) || 0) + (+x))); SY.v = K.sayiYaz(n); SY.hata = ''; K.sheetCiz(); },
        'il-sayi-tamam': () => {
            const i = K.ilac(SY.id); if (!i) return;
            const n = sayiOku(SY.v);
            if (n == null) { SY.hata = 'Yalnız rakam yazın. Yarım için 12,5 gibi yazın.'; K.sheetCiz(); return; }
            const once = i.stok, onceAcik = i.stokAcik;
            K.sheetKapat(true);
            if (n === once && onceAcik) { K.snack('Sayı aynı kaldı.'); return; }
            i.stok = n; i.stokAcik = true; K.yenile();
            K.snack(onceAcik ? `Kalan sayı ${K.sayiYaz(n)} ${birim(i)} oldu.` : `Stok takibi açıldı: ${K.sayiYaz(n)} ${birim(i)} kaldı.`, { eylem: 'Geri al', sure: 10, fn: () => { const x = K.ilac(i.id); if (x) { x.stok = once; x.stokAcik = onceAcik; K.yenile(); K.snack('Geri alındı.'); } } });
        },
    });

    /* ======================================================================
       Kullanma talimatı (prospektüs)
       ====================================================================== */
    const PR_TAMAM = new Set(); // bu oturumda alınmış talimatlar: ikinci açılışta bekleme yok

    /* Genel, ilaca özel olmayan nötr özet: klinik iddia yok, ilacın biçimine göre yanlış kalacak cümle yok.
       Cümleler eczacı onayı bekler. Asıl kaynak resmî kullanma talimatıdır. */
    const bolumler = i => {
        const s = sktBilgi(i);
        return [
            ['Nedir ve ne için kullanılır', `${i.ad}, kayıtta ${i.etken ? `etken maddesi ${i.etken} olan` : 'etken maddesi bilinmeyen'} bir ilaçtır. Ne için kullanılacağını doktorunuz belirler. Kesin bilgi resmî kullanma talimatındadır.`],
            ['Kullanmadan önce', 'Alerji, hamilelik, emzirme ya da başka ilaç kullanımı gibi durumlarda resmî kullanma talimatına bakın. Emin değilseniz doktorunuza ya da eczacınıza sorun.', P.dugme('Bu ilacın etkileşimlerine bak', { tur: 'ikincil', sinif: 'kucuk', e: 'il-etk-ilac', x: i.id })],
            ['Nasıl kullanılır', `Kayıtlı planınız: ${K.adetYaz(i.adet)} ${birim(i)}, ${gunde(i)}, ${talimat(i)}. Kullanım şekli için doktorunuzun söylediğine ve resmî kullanma talimatına uyun.`],
            ['Unutulan doz', 'Unutulan doz için ne yapılacağı ilaca göre değişir. Resmî kullanma talimatına bakın ya da doktorunuza ya da eczacınıza sorun.'],
            ['Olası yan etkiler', 'Yan etkiler ilaca göre değişir. Ayrıntılar resmî kullanma talimatındadır. Endişe verici bir belirti olursa doktorunuza ya da eczacınıza söyleyin.'],
            ['Saklama', `Saklama koşulları ilaca ve biçimine göre değişir. Kutudaki ve resmî kullanma talimatındaki saklama bilgisine uyun. Son kullanma tarihi geçen ilacı kullanmayın.${s ? ` Kayıtlı son kullanma tarihiniz: ${sktYaz(i.skt)}.` : ''}`],
            ['Genel uyarı', 'Unutulan dozu kapatmak için kendi kararınızla iki dozu birlikte almayın.'],
        ];
    };
    const prOnsoz = 'Bu genel bir özettir, resmî kullanma talimatına bakın.';
    const prOkunacak = i => `${prOnsoz} ${adGuc(i)} kullanma talimatı. ${bolumler(i).map(([b, m]) => `${b}. ${m}`).join(' ')}`;
    const prBasla = p => {
        p.zaman = setTimeout(() => { p.durum = 'hazir'; PR_TAMAM.add(p.id); if (K.tepe().p === p) K.ciz(); }, 900);
    };

    K.ekran('prospektus', {
        altli: true,
        ciz(p) {
            const i = K.ilac(p.id);
            if (!i) return `${P.ust('Kullanma talimatı')}${P.bos('İlaç bulunamadı', 'Bu ilaç silinmiş olabilir.', P.dugme('Geri dön', { tur: 'ikincil', e: 'geri' }))}`;
            if (!p.durum) p.durum = !K.s.ayar.yz ? 'izin' : PR_TAMAM.has(i.id) ? 'hazir' : K.s.cevrimdisi ? 'hata' : 'yukleniyor';
            const ust = P.ust('Kullanma talimatı', { alt: adGuc(i) });
            if (p.durum === 'yukleniyor') return `${ust}${P.bos('Kullanma talimatı hazırlanıyor', 'Bu birkaç saniye sürebilir.', '', '<span class="il-don" role="status" aria-label="Yükleniyor"></span>')}`;
            if (p.durum === 'izin') return `${ust}${P.bos('Yapay zekâ izni kapalı', 'Bu özet yapay zekâdan alınır ve izniniz olmadan hazırlanmaz. Resmî talimatı doğrudan açabilirsiniz.', P.dugme('İzin ver ve getir', { e: 'il-pr-izin', ikon: 'kalkan' }))}`;
            if (p.durum === 'hata') return `${ust}${P.bos('Bağlantı yok', 'Kullanma talimatı internetten alınır. Bağlanınca yeniden deneyin.', P.dugme('Yeniden dene', { e: 'il-pr-tekrar', ikon: 'yenile' }))}`;
            return `${ust}${P.serit('bilgi', 'Bu genel bir özettir, bu ilaca özel değildir. Asıl kaynak resmî kullanma talimatıdır.', { tur: 'bilgi' })}
            ${P.grup([P.satir({ ikon: 'ses', ad: 'Sesli dinle', alt: 'Telefon bu özeti size okur', e: 'il-pr-dinle', x: i.id, ok: false })])}
            <div style="height:16px"></div><div class="pr-metin">${bolumler(i).map(([b, m, ek]) => `<section class="pr-bolum"><h2>${kac(b)}</h2><p>${kac(m)}</p>${ek || ''}</section>`).join('')}</div>`;
        },
        alt(p) {
            return P.dugme('Resmî talimatı aç (PDF)', { tur: 'ana', e: 'demo-dis', x: 'TİTCK kullanma talimatı PDF\'i', ikon: 'belge' });
        },
        acildi(el, p) { if (p.durum === 'yukleniyor' && !p.zaman) prBasla(p); },
        kapandi() { K.sus(); },
    });

    K.eylem({
        'il-pr-dinle': id => {
            const i = K.ilac(id); if (!i) return;
            if (window.speechSynthesis && speechSynthesis.speaking) { K.sus(); K.snack('Okuma durduruldu.'); return; }
            K.snack(K.oku(prOkunacak(i)) ? 'Okunuyor. Durdurmak için yeniden dokunun.' : 'Bu tarayıcı sesli okumayı desteklemiyor.');
        },
        'il-pr-izin': async () => {
            const ok = await K.onay({ baslik: 'Yapay zekâ özelliklerine izin veriyor musunuz?', metin: 'Kullanma talimatı özeti yapay zekâdan alınır. Bunun için ilacın adı ve gücü yapay zekâ hizmetine gönderilir. İzin vermezseniz resmî kullanma talimatını açabilirsiniz. Kararınızı Ayarlar > Veri ve gizlilik bölümünden değiştirebilirsiniz.', evet: 'İzin veriyorum', hayir: 'İzin vermiyorum' });
            if (!ok) return;
            K.s.ayar.yz = true; K.kaydet();
            const p = K.tepe().p; p.durum = null; p.zaman = null; K.ciz();
        },
        'il-pr-tekrar': () => {
            const p = K.tepe().p; p.durum = null; p.zaman = null;
            if (K.s.cevrimdisi) { p.durum = 'hata'; K.snack('Hâlâ internet yok.'); K.ciz(); return; }
            K.ciz();
        },
    });

    /* ======================================================================
       İlaç etkileşimi
       ====================================================================== */
    const E = { sec: new Set(), ek: [], sonuc: null, ara: '' };

    const ogeler = () => {
        const kendi = K.s.ilaclar.map(i => ({ key: `i:${i.id}`, ad: i.ad, guc: i.guc, etken: i.etken, form: i.form, renk: i.renk, renk2: i.renk2, kendi: true, aktif: i.aktif }));
        const ek = E.ek.map(a => K.KATALOG.find(k => k.ad === a)).filter(Boolean).map(k => ({ key: `k:${k.ad}`, ad: k.ad, guc: k.guc, etken: k.etken, form: k.form, renk: k.renk, renk2: k.renk2, kendi: false, aktif: true }));
        return { kendi, ek, hepsi: [...kendi, ...ek] };
    };
    const SEVIYE = {
        yuksek: { y: 'Yüksek risk', ikon: 'uyari', sinif: 'gecikti', sira: 0 },
        orta: { y: 'Orta risk', ikon: 'bilgi', sinif: '', sira: 1 },
        dusuk: { y: 'Düşük risk', ikon: 'bilgi', sinif: '', sira: 2 },
    };
    const NE = {
        yuksek: 'Doktorunuza ya da eczacınıza hemen sorun. İlaçlarınızı kendiniz bırakmayın ya da değiştirmeyin.',
        orta: 'Doktorunuza ya da eczacınıza sorun. Birlikte kullanımın sizin için uygun olup olmadığını onlar söyler.',
        dusuk: 'Doktorunuza ya da eczacınıza sorun.',
    };
    /* Etken maddesi bilinmeyen ilaç eşleştirilmez: "kontrol edilemedi" olarak ayrılır, sahte risk çıkmaz */
    const etkenli = o => !!kat(o.etken);
    const bulguBul = secilen => {
        const r = [], gr = {}, bakilan = secilen.filter(etkenli);
        bakilan.forEach(o => { (gr[kat(o.etken)] = gr[kat(o.etken)] || []).push(o); });
        for (const l of Object.values(gr)) {
            if (l.length > 1) r.push({ duzey: 'yuksek', baslik: liste(l.map(o => o.ad)), metin: `${l.length === 2 ? 'İkisi de' : 'Hepsi'} aynı etken maddeyi içeriyor: ${l[0].etken}. Birlikte kullanırsanız aynı maddeyi gereğinden fazla almış olabilirsiniz.` });
        }
        for (const b of K.etkilesimBul(bakilan.map(o => o.etken))) {
            const x = bakilan.find(o => o.etken === b.a), y = bakilan.find(o => o.etken === b.b);
            if (x && y) r.push({ duzey: b.duzey, baslik: `${x.ad} ve ${y.ad}`, metin: b.metin });
        }
        return r.sort((a, b) => SEVIYE[a.duzey].sira - SEVIYE[b.duzey].sira);
    };

    const katalogIcerik = () => {
        const t = kelimeler(E.ara), var_ = new Set([...K.s.ilaclar.map(i => i.ad), ...E.ek]);
        const l = K.KATALOG.filter(k => !var_.has(k.ad) && t.every(x => kat(`${k.ad} ${k.etken}`).includes(x)));
        return `<div style="padding:0 16px">${P.alan('İlaç adı ya da etken madde', 'il-etk-ara', E.ara, { g: 'il-etk-ara-g', yer: 'Örn: Coumadin' })}</div>${l.length ? P.grup(l.map(k => P.satir({ on: P.hapKutu(k, 48), ad: adGuc(k), alt: k.etken, e: 'il-etk-katalog', x: k.ad, ok: false }))) : `<p>Aramanızla eşleşen ilaç bulunamadı. Adın bir kısmını ya da etken maddeyi deneyin.</p>`}<div style="height:8px"></div>`;
    };

    const ogeSatiri = o => {
        const s = E.sec.has(o.key);
        return `<div class="il-esatir"><button class="satir" role="checkbox" aria-checked="${s}" data-e="il-etk-sec" data-x="${kac(o.key)}">${P.goz(s ? 'dolu' : 'bos', 28)}${P.hapKutu(o, 48)}<span class="orta"><span class="ad" style="display:block">${kac(adGuc(o))}</span><span class="alt-yazi" style="display:block">${kac(o.etken || 'Etken maddesi bilinmiyor')}${o.aktif ? '' : ', duraklatıldı'}</span></span></button>${o.kendi ? '' : `<button class="ikon-dugme sade" data-e="il-etk-cikar" data-x="${kac(o.key)}" aria-label="${kac(o.ad)} listeden çıkar">${P.ikon('kapat')}</button>`}</div>`;
    };

    K.ekran('etkilesim', {
        altli: true,
        ciz(p) {
            if (!p.basladi) { p.basladi = true; E.sec = new Set(p.on && K.ilac(p.on) ? [`i:${p.on}`] : []); E.ek = []; E.sonuc = null; }
            const o = ogeler();
            if (E.sonuc) {
                const s = E.sonuc;
                const ust = P.ust('İlaç etkileşimi', { alt: s.bilinmeyen.length ? (s.bakilan ? `${s.bakilan} ilaç kontrol edildi, ${s.bilinmeyen.length} ilaç kontrol edilemedi` : `${s.bilinmeyen.length} ilaç kontrol edilemedi`) : `${s.ogeler.length} ilaç kontrol edildi` });
                const kc = `<div class="ic"><div class="il-kc">${s.ogeler.map(x => `<span>${P.hap(x, 30)}${kac(x.ad)}</span>`).join('')}</div></div><div style="height:16px"></div>`;
                if (s.durum === 'bekle') return `${ust}${kc}${P.bos('İlaçlar kontrol ediliyor', 'Bir saniye sürer.', '', '<span class="il-don" role="status" aria-label="Kontrol ediliyor"></span>')}`;
                const ofline = K.s.cevrimdisi ? P.serit('bulutkapali', 'İnternet yok. Yalnız telefondaki kısıtlı listeye bakıldı.', { tur: 'bilgi' }) : '';
                const bil = s.bilinmeyen.length ? `${P.serit('uyari', `Kontrol edilemedi: etken maddesi bilinmiyor (${liste(s.bilinmeyen.map(x => x.ad))}). Bu ilaç için eczacınıza ya da doktorunuza sorun.`)}` : '';
                if (!s.bulgu.length && s.bakilan < 2) {
                    return `${ust}${kc}${ofline}${bil}<p class="ikincil-yazi" style="margin:16px 20px 0">Karşılaştırmak için etken maddesi bilinen en az iki ilaç gerekir. Bu liste bilgi amaçlıdır ve doktorunuzun ya da eczacınızın yerini tutmaz.</p>`;
                }
                if (!s.bulgu.length) {
                    return `${ust}${kc}${ofline}${bil}${P.serit('bilgi', 'Bu ilaçlar için bilinen bir etkileşim bulunamadı. Bu, güvenli olduğu anlamına gelmez.', { tur: 'bilgi' })}${P.grup([P.satir({ ikon: 'eczane', ad: 'Eczacınıza ya da doktorunuza sorun', alt: 'Listemiz kısıtlıdır. Özellikle yeni bir ilaca başlarken mutlaka danışın.' })])}<p class="ikincil-yazi" style="margin:16px 20px 0">Bu liste bilgi amaçlıdır ve doktorunuzun ya da eczacınızın yerini tutmaz.</p>`;
                }
                return `${ust}${kc}${ofline}${bil}${P.serit('uyari', `${s.bulgu.length} etkileşim bulundu. Ayrıntıları okuyun ve doktorunuza ya da eczacınıza sorun.`)}<div class="grup">${s.bulgu.map(b => { const v = SEVIYE[b.duzey]; return `<div class="satir-ek il-bulgu"><span class="ad">${kac(b.baslik)}</span>${sade(v.ikon, v.y, v.sinif)}<p>${kac(b.metin)}</p><p class="il-ne"><b>Ne yapmalı:</b> ${kac(NE[b.duzey])}</p></div>`; }).join('')}</div><p class="ikincil-yazi" style="margin:16px 20px 0">Bu liste kısıtlıdır ve bilgi amaçlıdır. Listede olmayan bir etkileşim, olmadığı anlamına gelmez.</p>`;
            }
            const n = o.hepsi.filter(x => E.sec.has(x.key)).length;
            const hepsiSecili = o.kendi.length > 0 && o.kendi.every(x => E.sec.has(x.key));
            const hepsiDugme = o.kendi.length > 1 ? P.dugme(hepsiSecili ? 'Seçimi temizle' : 'İlaçlarımın hepsini seç', { tur: 'metin', sinif: 'kucuk', e: 'il-etk-hepsi' }) : '';
            return `${P.ust('İlaç etkileşimi', { alt: 'Birlikte kullandığınız ilaçlar birbirini etkiliyor mu?' })}
            ${P.bolum('Kontrol edilecek ilaçlar', '', n < 2 ? 'En az iki ilaç seçin. Kullanmadığınız bir ilacı da ekleyebilirsiniz.' : `${n} ilaç seçildi.`)}
            ${hepsiDugme ? `<div class="ic" style="display:flex;justify-content:flex-end;margin-bottom:8px">${hepsiDugme}</div>` : ''}
            ${o.kendi.length ? `<div class="grup">${o.kendi.map(ogeSatiri).join('')}</div>` : P.serit('bilgi', 'Listenizde ilaç yok. Aşağıdan ilaç ekleyerek de kontrol edebilirsiniz.', { tur: 'bilgi' })}
            ${o.ek.length ? `${P.bolum('Eklediğiniz ilaçlar')}<div class="grup">${o.ek.map(ogeSatiri).join('')}</div>` : ''}
            <div style="height:12px"></div>${P.grup([P.satir({ ikon: 'arti', ad: 'Başka bir ilaç ekle', alt: 'Listenizde olmayan bir ilacı da kontrol edin', e: 'il-etk-ekle', ok: false })])}`;
        },
        alt() {
            if (E.sonuc) return E.sonuc.durum === 'bekle' ? P.dugme('Kontrol ediliyor', { kapali: true, sinif: 'tam' }) : P.dugme('Seçimi değiştir', { tur: 'ikincil', e: 'il-etk-degistir', sinif: 'tam', ikon: 'yenile' });
            const n = ogeler().hepsi.filter(x => E.sec.has(x.key)).length;
            return P.dugme(n >= 2 ? `${n} ilacı kontrol et` : 'Kontrol için iki ilaç seçin', { e: 'il-etk-kontrol', kapali: n < 2, sinif: 'tam', ikon: 'etkilesim' });
        },
        geri() { if (E.sonuc) { E.sonuc = null; K.ciz(); return false; } },
    });

    K.eylem({
        'il-etk-sec': key => { if (E.sec.has(key)) E.sec.delete(key); else E.sec.add(key); K.ciz(); },
        'il-etk-hepsi': () => { const k = ogeler().kendi; if (k.every(x => E.sec.has(x.key))) k.forEach(x => E.sec.delete(x.key)); else k.forEach(x => E.sec.add(x.key)); K.ciz(); },
        'il-etk-cikar': key => { const ad = key.slice(2); E.ek = E.ek.filter(a => a !== ad); E.sec.delete(key); K.ciz(); K.snack(`${ad} listeden çıkarıldı.`); },
        'il-etk-ekle': () => { E.ara = ''; K.snackKapat(); K.sheet({ baslik: 'Başka bir ilaç ekle', icerik: katalogIcerik }); },
        'il-etk-ara-g': v => { E.ara = v; K.sheetCiz(); },
        'il-etk-katalog': ad => { if (!E.ek.includes(ad)) E.ek.push(ad); E.sec.add(`k:${ad}`); K.sheetKapat(true); K.ciz(); K.snack(`${ad} eklendi ve seçildi.`); },
        'il-etk-kontrol': () => {
            const secilen = ogeler().hepsi.filter(x => E.sec.has(x.key));
            if (secilen.length < 2) return;
            K.snackKapat();
            const s = { durum: 'bekle', ogeler: secilen, bulgu: bulguBul(secilen), bilinmeyen: secilen.filter(x => !etkenli(x)), bakilan: secilen.filter(etkenli).length };
            E.sonuc = s; K.ciz();
            setTimeout(() => { if (E.sonuc === s) { s.durum = 'hazir'; if (K.tepe().ad === 'etkilesim') { K.ciz(); const e = document.querySelector('.ekran'); if (e) e.scrollTop = 0; } } }, 700);
        },
        'il-etk-degistir': () => { E.sonuc = null; K.ciz(); },
    });
})();
