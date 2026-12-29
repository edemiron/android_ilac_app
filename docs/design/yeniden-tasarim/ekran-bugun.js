/* Bugün, doz pencereleri, tam ekran alarm, kilit ekranı, bakıcı hatırlatması */
(function () {
    const K = window.K, P = window.P, kac = K.kac;
    let seciliGoz = null, seciliGun = null; // kullanıcı başka bir göze dokunduysa (yalnız o gün için)

    const adet = n => ({ 1: 'Aldım', 2: 'İkisini de aldım', 3: 'Üçünü de aldım' })[n] || `${n} ilacı da aldım`;
    const altSatir = d => `${K.dozYaz(d.ilac)}${d.ilac.talimat !== 'any_time' ? `, ${K.TALIMAT[d.ilac.talimat].toLocaleLowerCase('tr')}` : ''}`;
    const selam = () => { const h = K.simdi().getHours(); return h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; };
    const dinleDugme = ds => `<button class="ikon-dugme" data-e="dinle" data-x="${ds.map(d => d.k).join(',')}" aria-label="Dinle">${P.ikon('ses')}</button>`;
    const gorGoreli = dk => { const y = K.goreli(dk); return `<span class="goreli ${y.endsWith('geçti') ? 'gec' : ''}" style="min-width:0">${y}</span>`; };

    const ilacSatir = d => `<button class="doz-ilac" data-e="doz" data-x="${d.k}" aria-label="${kac(d.ilac.ad)}, ${P.dozDurumYazi(d)}. Seçenekleri aç">${P.hap(d.ilac, 46)}<span class="orta" style="text-align:left"><span class="ad" style="display:block">${kac(d.ilac.ad)}</span><span class="alt-yazi" style="display:block">${kac(altSatir(d))}</span></span>${d.durum === 'alindi' || d.durum === 'atlandi' ? `<span class="alt-yazi" style="color:#fff;font-weight:700">${P.dozDurumYazi(d)}</span>` : P.ikon('noktalar')}</button>`;

    function dozAlani(gozler) {
        const s = K.siradaki();
        const g = seciliGoz && gozler.find(x => x.id === seciliGoz);
        const kendi = g && !(s && s.dozlar[0].dilim === g.id);
        if (kendi) {
            if (!g.toplam) return `<div class="doz-alani"><div class="kutu-sonuc"><div><h2>${g.ad} gözü boş</h2><p>Bu vakitte planlı ilacınız yok.</p></div></div><button class="kutu-dugme" style="width:100%" data-e="goz-sec" data-x="">Sıradaki doza dön</button></div>`;
            /* Aynı gözde iki ayrı saat varsa düğme yalnız ilk bekleyen saati kapatır */
            const bekleyen = g.dozlar.filter(K.acikMi);
            const acik = bekleyen.filter(d => K.hedefDk(d) === K.hedefDk(bekleyen[0]));
            const kacti = acik.some(d => d.durum === 'kacti');
            const onden = acik.length && K.hedefDk(acik[0]) - K.simdiDk() > 45;
            const saat = acik.length ? K.dkSaat(K.hedefDk(acik[0])) : g.dozlar[0].saat;
            return `<div class="doz-alani"><div class="ne-zaman"><span class="saat">${saat}</span>${acik.length ? gorGoreli(K.hedefDk(acik[0])) : `<span class="goreli">${K.DURUM[g.durum]}</span>`}</div><div class="doz-listesi">${(acik.length ? acik : g.dozlar).map(ilacSatir).join('')}</div>${acik.length ? `<button class="aldim ${kacti || onden ? 'erken' : ''}" data-e="al" data-x="${acik.map(d => d.k).join(',')}">${P.ikon(onden ? 'saat' : 'tik', 28)}${kacti ? 'Geç de olsa aldım' : onden ? 'Erken aldım' : adet(acik.length)}</button><div class="dugmeler" style="margin-top:10px">${kacti ? `<button class="kutu-dugme" data-e="gec-kaldim" data-x="${acik[0].k}">Geciken doz için ne yapmalı?</button>` : ''}<button class="kutu-dugme" data-e="atla" data-x="${acik.map(d => d.k).join(',')}">Dozu atla</button></div>` : `<button class="kutu-dugme" style="width:100%" data-e="goz-sec" data-x="">Sıradaki doza dön</button>`}</div>`;
        }
        if (s) {
            const ks = s.dozlar.map(d => d.k).join(',');
            const erken = s.dk - K.simdiDk() > 45;
            const hak = K.erteleHakki(s.dozlar[0].k);
            const son = !erken ? '' : K.sonAlinis(s.dozlar[0].ilac.id);
            return `<div class="doz-alani"><div class="ne-zaman" style="flex-wrap:nowrap"><span class="saat">${s.saat}</span>${gorGoreli(s.dk)}<span style="margin-left:auto;flex:none">${dinleDugme(s.dozlar)}</span></div>${s.dozlar[0].tarih < K.bugun() ? `<p style="font-weight:700;margin-top:6px">Dünün ${s.dozlar[0].saat} dozu</p>` : ''}<div class="doz-listesi">${s.dozlar.map(ilacSatir).join('')}</div>${son ? `<p style="color:var(--kutu-yazi2);font-size:var(--y15);margin:-4px 0 10px">Son alınış: ${son}</p>` : ''}<button class="aldim ${erken ? 'erken' : ''}" data-e="al" data-x="${ks}">${P.ikon(erken ? 'saat' : 'tik', 28)}${erken ? 'Erken aldım' : adet(s.dozlar.length)}</button>${erken ? '' : `<div class="dugmeler" style="margin-top:10px">${hak > 0 ? `<button class="kutu-dugme" data-e="ertele-sor" data-x="${ks}">${P.ikon('saat', 20)}Ertele</button>` : ''}<button class="kutu-dugme" data-e="atla" data-x="${ks}">${P.ikon('atla', 20)}Dozu atla</button></div>${hak > 0 ? '' : '<p style="color:var(--kutu-yazi2);font-size:var(--y15);margin-top:8px">Erteleme hakkı bitti. Aldım ya da Dozu atla seçin.</p>'}`}</div>`;
        }
        const ds = gozler.flatMap(x => x.dozlar), y = K.yarinIlk();
        const yarin = y ? `Sıradaki doz yarın ${y.saat}, ${y.dozlar.map(d => d.ilac.ad).join(' ve ')}.` : 'Yarın için planlı doz yok.';
        if (!K.s.ilaclar.length) return `<div class="doz-alani"><div class="kutu-sonuc"><div><h2>Kutunuz boş</h2><p>İlk ilacınızı ekleyin. Saati gelince telefonunuz çalar, aldığınızda gözün kapağı kapanır.</p></div></div><button class="aldim" style="margin-top:12px" data-e="git" data-x="ekle">${P.ikon('arti', 28)}İlaç ekle</button></div>`;
        if (!ds.length) return `<div class="doz-alani"><div class="kutu-sonuc"><div><h2>Bugün planlı doz yok</h2><p>${yarin}</p></div></div></div>`;
        const say = x => ds.filter(d => d.durum === x).length;
        const kalan = [say('atlandi') && `${say('atlandi')} doz atlandı`, say('kacti') && `${say('kacti')} doz kaçtı`].filter(Boolean).join(', ');
        return `<div class="doz-alani"><div class="kutu-sonuc"><div><h2>${kalan ? 'Bekleyen doz kalmadı' : 'Bugünün kutusu tamam'}</h2><p>${kalan ? `${say('alindi')} doz alındı, ${kalan}. ` : ''}${yarin}</p></div></div></div>`;
    }

    K.ekran('bugun', {
        sekme: 'bugun', canli: true, kutuUst: true,
        ciz() {
            const b = K.bugun(), dozlar = K.dozlar(b), gozler = K.gozler(b, dozlar);
            const s = K.siradaki();
            if (seciliGun !== K.bugun()) { seciliGoz = null; seciliGun = K.bugun(); }
            const odak = seciliGoz || (s ? s.dozlar[0].dilim : null);
            const okunmadi = K.s.bildirimler.some(x => !x.okundu);
            const kolay = K.s.ayar.kolay;
            const eksik = !K.s.izin.bildirim ? 'Bildirim izni kapalı. Alarm çalmaz.' : !K.s.izin.alarm ? 'Tam zamanında alarm izni kapalı. Alarm geç çalabilir.' : !K.s.izin.pil ? 'Pil kısıtlaması açık. Alarm gecikebilir.' : !K.s.izin.tamEkran ? 'Tam ekran izni kapalı. Alarm yalnız bildirim olarak gelir.' : '';
            const kacan = dozlar.filter(d => d.durum === 'kacti');
            const stok = K.s.ilaclar.filter(K.stokAz);
            const gecen = K.s.hastalar.filter(h => h.dozlar.some(d => ['gecikti', 'kacti'].includes(d.durum)));
            const ad = K.s.kullanici.ad.split(' ')[0];
            return `<section class="bugun-kutu kutu-zemin">
                <div class="baslik"><div class="orta"><h1>${K.tarihYaz(b)}</h1><p>${selam()}${ad ? `, ${kac(ad)}` : ''}</p></div>
                ${P.ikonDugme('zil', okunmadi ? 'Bildirimler, okunmamış var' : 'Bildirimler', { e: 'git', x: 'bildirimler', nokta: okunmadi })}<button class="sos-dugme" data-e="sos" aria-label="Acil durum, SOS">SOS</button></div>
                ${P.kutu(gozler, { secili: odak, kapanan: K.kapanan })}
                ${dozAlani(gozler)}
            </section>
            <div style="height:16px"></div>
            ${eksik ? P.serit('uyari', eksik, { e: 'git', x: 'izinler', dugme: 'İzinlere git' }) : ''}
            ${K.s.cevrimdisi ? P.serit('bulutkapali', 'İnternet yok. Alarmlar çalışır, kayıtlar bağlanınca yakınlarınıza gider.', { tur: 'bilgi' }) : ''}
            ${kacan.length && seciliGoz !== kacan[0].dilim ? P.serit('uyari', kacan.every(d => d.saat === kacan[0].saat) ? `${kacan[0].saat} dozu kaçtı: ${kacan.map(d => d.ilac.ad).join(', ')}` : `Bugün ${kacan.length} doz kaçtı: ${[...new Set(kacan.map(d => d.saat))].join(' ve ')}`, { tur: 'tehlike', e: 'goz-sec', x: kacan[0].dilim, dugme: 'Kaçan dozu göster' }) : ''}
            ${dozlar.length ? P.bolum('Günün listesi', `${dozlar.filter(d => d.durum === 'alindi').length} / ${dozlar.length} alındı`) + P.grup([...K.dundenKalan(), ...dozlar].map(d => P.satir({ on: P.goz(d.durum, 28), ad: `${d.ilac.ad}${d.ilac.guc ? ' ' + d.ilac.guc : ''}`, alt: d.tarih < b ? `Dün ${d.saat}` : `${d.saat}, ${K.dilim(d.saat) === 'ogle' ? 'öğle' : K.DILIMLER.find(x => x.id === d.dilim).ad.toLocaleLowerCase('tr')}`, sag: P.durumEtiketi(d.durum, P.dozDurumYazi(d)), e: 'doz', x: d.k, ok: false }))) : ''}
            ${kolay ? '' : `${gecen.length || stok.length ? P.bolum('Dikkat gerekenler') : ''}${P.grup([
                ...gecen.map(h => { const d = h.dozlar.find(x => ['gecikti', 'kacti'].includes(x.durum)); return P.satir({ on: P.avatar(h.ad, 44), ad: `${h.yakinlik} ${d.saat} dozunu işaretlemedi`, alt: `${d.ad}, ${h.son} güncellendi`, e: 'git', x: 'hasta', p: { id: h.id } }); }),
                ...stok.map(i => P.satir({ on: P.hapKutu(i, 44), ad: `${i.ad} azalıyor`, alt: P.stokYazi(i), e: 'git', x: 'ilac', p: { id: i.id } })),
            ])}`}`;
        },
        kapandi() { seciliGoz = null; },
    });
    K.eylem('goz-sec', x => { seciliGoz = !x || x === seciliGoz ? null : x; K.ciz(); });
    K.eylem('al', async x => { const r = await K.al(x.split(',')); if (r) { seciliGoz = null; K.ciz(); } });
    let dinleZ = null;
    K.eylem('dinle', (x, h) => {
        if (window.speechSynthesis && speechSynthesis.speaking) { K.sus(); clearInterval(dinleZ); h.setAttribute('aria-label', 'Dinle'); K.snack('Okuma durduruldu.'); return; }
        const ds = x.split(',').map(K.dozBul).filter(Boolean);
        if (!K.oku(K.okumaMetni(ds.map(d => d.ilac)))) { K.snack('Bu tarayıcı sesli okumayı desteklemiyor.'); return; }
        K.snack('Okunuyor. Durdurmak için yeniden dokunun.');
        h.setAttribute('aria-label', 'Okumayı durdur'); clearInterval(dinleZ);
        dinleZ = setInterval(() => { if (!speechSynthesis.speaking || !h.isConnected) { clearInterval(dinleZ); if (h.isConnected) h.setAttribute('aria-label', 'Dinle'); } }, 500);
    });

    /* ---------- Doz penceresi ---------- */
    K.eylem('doz', k => {
        const d = K.dozBul(k); if (!d) return;
        const gelecek = d.tarih > K.bugun();
        const bitti = !K.acikMi(d);
        const s = (ikon, ad, alt, e, x, tehlike) => P.satir({ ikon, ad, alt, e, x, tehlike, ok: false });
        K.sheet({
            baslik: `${d.ilac.ad}${d.ilac.guc ? ' ' + d.ilac.guc : ''}`,
            icerik: `<div style="display:flex;gap:14px;align-items:center;padding:0 22px 16px">${P.hapKutu(d.ilac, 64)}<div><div style="font-weight:700">${d.tarih === K.bugun() ? '' : K.tarihYaz(d.tarih) + ', '}${d.saat}</div><div class="ikincil-yazi">${kac(altSatir(d))}</div><div style="margin-top:6px">${P.durumEtiketi(d.durum, P.dozDurumYazi(d))}</div></div></div>${P.grup(gelecek ? [] : bitti ? [
                s('geri_al', 'Yanlış işaretledim, geri al', 'Doz yeniden bekler, stok düzelir', 'doz-geri', k),
            ] : [
                s('tik', d.durum === 'kacti' ? 'Geç de olsa aldım' : 'Aldım', '', 'doz-al', k),
                d.tarih === K.bugun() && d.durum !== 'kacti' && K.erteleHakki(k) > 0 ? s('saat', 'Ertele', '', 'ertele-sor', k) : '',
                ['kacti', 'gecikti'].includes(d.durum) ? s('soru', 'Geciken doz için ne yapmalı?', '', 'gec-kaldim', k) : '',
                s('atla', 'Dozu atla', 'Nedenini sorarız', 'atla', k),
            ])}${P.grup([s('hap', 'İlacın sayfasını aç', '', 'ilac-ac', d.ilac.id)])}`,
        });
    });
    K.eylem('ilac-ac', id => K.git('ilac', { id }));
    K.eylem('doz-al', async k => { K.sheetKapat(true); await K.al(k); });
    K.eylem('doz-geri', k => {
        const d = K.dozBul(k), alindi = d.durum === 'alindi';
        K.dozGeriAl([{ k, kayit: d.tarih < K.bugun() ? { d: 'kacti', t: null } : null, ertele: null, dusen: alindi ? ((K.s.kayit[k] || {}).dusen || 0) : 0, d }]);
        K.sheetKapat(true); K.yenile(); K.snack(d.tarih < K.bugun() ? 'Kayıt düzeltildi: kaçtı.' : 'Geri alındı. Doz yeniden bekliyor.');
    });

    /* ---------- Ertele ---------- */
    K.eylem('ertele-sor', x => {
        const hak = K.erteleHakki(x.split(',')[0]);
        K.sheet({ baslik: 'Ne kadar sonra çalsın?', icerik: `<p>${hak === 1 ? 'Son erteleme hakkınız.' : `${hak} erteleme hakkınız var.`}</p><div class="ic" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${[5, 10, 15, 30].map(n => `<button class="dugme ikincil buyuk" data-e="ertele" data-x="${n}" data-k="${x}">${n} dakika</button>`).join('')}</div><div style="height:16px"></div>` });
    });
    K.eylem('ertele', (n, h) => { const ks = h.dataset.k.split(','); K.sheetKapat(true); if (K.alarmDurum) K.alarmBitir(); K.ertele(ks, +n); });

    /* ---------- Atla ---------- */
    K.eylem('atla', x => {
        let neden = null, not = '';
        const alarmda = K.alarmDurum; if (alarmda) K.alarmSustur();
        const gizliKilit = K.s.ayar.adGizle && K.kilitli;
        const ks = x.split(',');
        let kaydedildi = false;
        K.eylem('atla-neden', n => { neden = n; K.sheetCiz(); });
        K.eylem('atla-not', v => { not = v; });
        K.eylem('atla-kaydet', () => { kaydedildi = true; K.sheetKapat(true); if (K.alarmDurum) K.alarmBitir(); K.atla(ks, neden, not); if (neden === 'side_effect') K.bilgi('Yan etki kaydedildi', 'Doktorunuza ya da eczacınıza haber verin. Nefes darlığı, yüzde şişme gibi acil bir durumda 112’yi arayın.'); });
        K.sheet({
            baslik: 'Bu dozu neden atlıyorsunuz?',
            icerik: () => `<p>Nedeni doktor raporunuzda görünür.${!gizliKilit && ks.some(k => K.dozBul(k).ilac.kritik) ? ' Bu ilaç hayati olarak işaretli; doktorunuza danışmadan atlamayın.' : ''}</p>${P.secenekler(K.ATLAMA, neden, 'atla-neden')}${neden === 'other' ? `<div class="ic" style="padding-top:14px">${P.alan('Kısaca yazın', 'atla-not', not, { g: 'atla-not', enCok: 120, yer: 'Örn: midem bulandı' })}</div>` : ''}`,
            alt: () => `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Dozu atla', { tur: 'tehlike', e: 'atla-kaydet', kapali: !neden })}`,
            kapandi: () => { if (!kaydedildi && alarmda && K.alarmDurum === alarmda && !alarmda.sustu) K.alarmCal(alarmda.anahtarlar); },
        });
    });

    /* ---------- Geç mi kaldım? Uygulama karar vermez, yönlendirir ---------- */
    K.eylem('gec-kaldim', k => {
        const d = K.dozBul(k), bugun = K.bugun(), gecmis = d.tarih < bugun;
        const g = Math.max(0, K.gunFark(d.tarih, bugun) * 1440 + Math.floor(K.simdiDk()) - K.saatDk(d.saat));
        const sonraki = K.dozlar(d.tarih).find(x => x.ilac.id === d.ilac.id && K.saatDk(x.saat) > K.saatDk(d.saat));
        const gun = gecmis ? `${K.tarihYaz(d.tarih, false)} günü ` : '';
        const sonrakiYazi = sonraki ? `${gecmis ? 'O gün aynı' : 'Aynı'} ilacın sonraki dozu ${sonraki.saat}.` : `${gecmis ? 'O gün' : 'Bugün'} aynı ilacın başka dozu yok.`;
        K.sheet({ baslik: `Bu doz ${K.sureYaz(g)} gecikti`, icerik: `<p>${kac(d.ilac.ad)} için planlanan zaman ${gun}${d.saat}. ${sonrakiYazi}</p>${P.grup([P.satir({ ikon: 'telefon', ad: 'Doktorunuza ya da eczacınıza sorun', alt: 'Ne yapacağınıza onlar karar verir.' }), P.satir({ ikon: 'belge', ad: 'Kullanma talimatına bakın', alt: '“Almayı unutursanız” bölümüne bakın.', e: 'prospektus-ac', x: d.ilac.id }), P.satir({ ikon: 'uyari', ad: 'Unutulan dozu kapatmak için kendi kararınızla iki dozu birlikte almayın.' })])}<div style="height:8px"></div>`, alt: P.dugme('Anladım', { e: 'sheet-kapat' }) });
    });
    K.eylem('prospektus-ac', id => { if (K.alarmDurum) return K.snack('Önce alarmı yanıtlayın.'); K.git('prospektus', { id }); });

    /* ---------- Tam ekran alarm ---------- */
    K.ekranAlarm = a => {
        const ds = a.anahtarlar.map(K.dozBul).filter(Boolean);
        const gizli = K.s.ayar.adGizle && K.kilitli;
        a.secim = a.secim || new Set(a.anahtarlar);
        const hak = ds.length ? K.erteleHakki(ds[0].k) : 1;
        const n = a.secim.size, dk = K.s.ayar.erteleDk;
        const dunden = ds.length ? K.gunFark(ds[0].tarih, K.bugun()) : 0; // gece yarısını aşan doz
        const gec = ds.length ? Math.floor(K.simdiDk()) + 1440 * dunden - K.saatDk(ds[0].saat) : 0;
        const kritik = !gizli && ds.some(d => d.ilac.kritik);
        const sesDugme = a.bitti || a.test ? '' : a.sustu ? `<span role="status" style="display:flex;align-items:center;gap:6px;padding-top:8px;color:var(--kutu-yazi2);font-size:var(--y15)">${P.ikon('sessiz', 20)}Ses kapatıldı</span>` : `<button class="ikon-dugme" style="background:var(--kutu-kapak);color:#fff" data-e="alarm-sustur" aria-label="Sesi kapat">${P.ikon('sessiz')}</button>`;
        return `<section class="alarm kutu-zemin ${a.bitti ? 'bitti' : ''}" role="alertdialog" aria-label="İlaç alarmı" aria-describedby="alarm-ilaclar" tabindex="-1">
            <div class="a-ust"><div><div class="a-saat" data-saat>${K.saatYaz(K.simdi())}</div>
            <div class="a-alt">${a.test ? 'Test alarmı' : gec > 5 ? `${dunden ? 'Dünün ' : ''}${ds[0].saat} dozu, ${K.sureYaz(gec)} gecikti` : 'İlaç zamanı'}${kritik ? ', hayati ilaç' : ''}</div></div>${sesDugme}</div>
            <div class="buyuk-goz"><div class="haplar">${a.test ? P.ikon('zil', 92) : gizli ? P.ikon('hap', 92) : ds.map(d => P.hap(d.ilac, ds.length > 2 ? 78 : ds.length > 1 ? 104 : 140)).join('')}</div><div class="kapak"><span class="m">${P.ikon('tik', 46)}</span><b>${a.test ? 'Alarm çalışıyor' : `Alındı ${K.saatYaz(K.simdi())}`}</b></div></div>
            <div id="alarm-ilaclar">${a.test ? '<div class="a-ilac"><div class="ad">Alarmınız çalışıyor</div><div class="alt-yazi">Gerçek alarm da böyle, kilit ekranının üstünde açılır.</div></div>' : gizli ? `<div class="a-ilac"><div class="ad">İlacın adı gizli</div><div class="alt-yazi">${ds.length > 1 ? `${ds.length} ilaç var. ` : ''}Görmek için telefonun kilidini açın.</div></div>` : ds.length === 1 ? `<div class="a-ilac"><div class="ad">${kac(ds[0].ilac.ad)}</div><div class="alt-yazi">${kac(altSatir(ds[0]))}</div></div>` : ds.map(d => `<button class="doz-ilac" role="checkbox" aria-checked="${a.secim.has(d.k)}" data-e="alarm-sec" data-x="${d.k}"><span class="goz-isaret" style="width:34px;height:34px;border-color:#fff;color:var(--kutu);${a.secim.has(d.k) ? 'background:#fff' : ''}">${a.secim.has(d.k) ? P.ikon('tik', 24) : ''}</span><span class="orta" style="text-align:left"><span class="ad" style="display:block">${kac(d.ilac.ad)}</span><span class="alt-yazi" style="display:block">${kac(altSatir(d))}</span></span></button>`).join('')}</div>
            <div class="esnek"></div>
            ${a.bitti ? '' : a.test ? `<button class="aldim" data-e="alarm-kapat">${P.ikon('tik', 32)}Tamam, duydum</button>` : `
            ${n < ds.length && n ? `<p style="margin-bottom:10px;color:var(--kutu-yazi2)">${hak > 0 ? `Seçmediğiniz ilaç ${dk} dakika sonra yeniden çalar.` : 'Seçmediğiniz ilaç listede bekler.'}</p>` : ''}
            <button class="aldim" data-e="alarm-al" ${n ? '' : 'disabled style="opacity:.5"'}>${P.ikon('tik', 34)}${n === ds.length ? adet(n) : n ? 'Seçtiğimi aldım' : 'İlaç seçin'}</button>
            <div class="dugmeler" style="margin-top:12px">${hak > 0 ? `<button class="kutu-dugme iki" data-e="alarm-ertele"><span>${dk} dakika ertele</span><small>${hak} hakkınız var</small></button>` : ''}<button class="kutu-dugme" data-e="atla" data-x="${a.anahtarlar.join(',')}">Dozu atla</button></div>
            ${hak > 0 ? '' : '<p style="margin-top:10px;color:var(--kutu-yazi2)">Erteleme hakkı bitti.</p>'}`}
        </section>`;
    };
    K.eylem('alarm-sustur', () => { const a = K.alarmDurum; if (!a || a.bitti || a.sustu) return; a.sustu = true; K.alarmSustur(); K.alarmCiz(); });
    K.eylem('alarm-sec', k => { const s = K.alarmDurum.secim; if (s.has(k)) s.delete(k); else s.add(k); K.alarmCiz(); });
    const kapakKapat = son => { K.alarmSustur(); K.alarmDurum.bitti = true; const e = document.querySelector('.alarm'); e.classList.add('bitti'); e.querySelectorAll('.aldim,.kutu-dugme').forEach(b => { b.disabled = true; b.style.visibility = 'hidden'; }); setTimeout(son, 1700); };
    K.eylem('alarm-al', () => {
        const a = K.alarmDurum; if (!a || a.bitti) return;
        K.s.calan = null; // yanıt verildi: sayfa yenilense de yeniden çalmasın
        const alinacak = a.anahtarlar.filter(k => a.secim.has(k)), kalan = a.anahtarlar.filter(k => !a.secim.has(k));
        const kayit = K.dozAl(alinacak);
        if (kalan.length && K.erteleHakki(kalan[0]) > 0) K.ertele(kalan, K.s.ayar.erteleDk);
        K.kaydet();
        kapakKapat(() => { K.alarmBitir(); if (K.kilitli) K.kilitCiz(); if (kayit.length) K.alindiCubugu(kayit); });
    });
    K.eylem('alarm-ertele', () => { const a = K.alarmDurum; if (!a || a.bitti) return; K.alarmBitir(); K.ertele(a.anahtarlar, K.s.ayar.erteleDk); if (K.kilitli) K.kilitCiz(); });
    K.eylem('alarm-kapat', () => kapakKapat(() => { K.alarmBitir(); K.snack('Test alarmı çaldı.'); }));

    /* ---------- Kilit ekranı ve uygulama kilidi ---------- */
    K.kilitli = false; let pinModu = false, pinGiris = '', pinHata = '', pinYanlis = 0, pinBekle = 0;
    K.kilitle = () => { K.sheetKapat(true); K.snackKapat(); K.kilitli = true; pinModu = false; K.kilitCiz(); (K.kilitlenince || []).forEach(f => f()); if (K.alarmDurum) K.alarmCiz(); };
    K.kilitCiz = () => {
        const kap = document.querySelector('#kilit');
        if (!K.kilitli) { kap.innerHTML = ''; K.cerceve(); return; }
        const s = K.siradaki();
        kap.innerHTML = pinModu
            ? `<section class="kilit" style="background:var(--zemin);color:var(--murekkep);padding:96px 0 40px" aria-label="Uygulama kilidi"><h2 style="text-align:center;font-size:26px">PIN’inizi girin</h2><p class="pin-hata" style="text-align:center;padding:6px 30px 0;min-height:52px;color:${pinHata ? 'var(--tehlike)' : 'var(--murekkep2)'}" role="status">${pinHata || 'İlaçlarınızı yalnız siz görün.'}</p>${K.pinGozler(pinGiris.length)}${K.tusTakimi('kilit-tus', K.s.ayar.biyo)}<p class="ac" style="color:var(--murekkep2);font-weight:400">Alarm çalarsa PIN girmeden yanıtlayabilirsiniz.</p></section>`
            : `<section class="kilit" aria-label="Kilit ekranı"><div class="ks" data-saat>${K.saatYaz(K.simdi())}</div><div class="kt">${K.tarihYaz(K.bugun())}</div>${s ? `<button class="bildirim-kart" data-e="kilit-ac"><div class="ustu">${P.ikon('hap', 18)} İlaç Hatırlatıcı<span style="margin-left:auto">${s.saat}</span></div><div class="bi">${K.s.ayar.adGizle ? 'İlaç zamanı' : `Sıradaki: ${s.dozlar.map(d => kac(d.ilac.ad)).join(', ')}`}</div><div class="bm">${K.goreli(s.dk)}</div></button>` : ''}<button class="ac" data-e="kilit-ac">${P.ikon('kilit', 26).replace('<svg', '<svg style="margin:0 auto 8px"')}Açmak için dokunun</button></section>`;
        K.cerceve();
        const kilit = kap.querySelector('.kilit'); kilit.tabIndex = -1; if (!K.alarmDurum) kilit.focus({ preventScroll: true });
    };
    K.pinGozler = n => `<div class="pin-gozler" role="img" aria-live="polite" aria-label="${n} hane girildi">${Array.from({ length: 6 }, (_, i) => `<i class="${i < n ? 'd' : ''}"></i>`).join('')}</div>`;
    K.tusTakimi = (e, parmak) => `<div class="tuslar">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-e="${e}" data-x="${n}">${n}</button>`).join('')}<button class="b" ${parmak ? `data-e="${e}" data-x="p" aria-label="Parmak iziyle aç"` : 'disabled aria-hidden="true"'}>${parmak ? P.ikon('parmak', 34) : ''}</button><button data-e="${e}" data-x="0">0</button><button class="b" data-e="${e}" data-x="s">Sil</button></div>`;
    const ac = () => { K.kilitli = false; pinModu = false; pinGiris = ''; K.kilitCiz(); K.ciz(); if (K.alarmDurum) K.alarmCiz(); else { const e = document.querySelector('.ekran'); if (e) e.focus({ preventScroll: true }); } };
    /* PIN tuşlarında tuş takımı yeniden çizilmez: odak tuşta kalır, yalnız gözler ve hata satırı değişir */
    const pinGuncelle = () => {
        const g = document.querySelector('#kilit .pin-gozler'), h = document.querySelector('#kilit .pin-hata');
        if (!g || !h) return K.kilitCiz();
        g.setAttribute('aria-label', `${pinGiris.length} hane girildi`);
        g.querySelectorAll('i').forEach((i, n) => i.classList.toggle('d', n < pinGiris.length));
        h.textContent = pinHata || 'İlaçlarınızı yalnız siz görün.'; h.style.color = pinHata ? 'var(--tehlike)' : 'var(--murekkep2)';
    };
    K.eylem('kilit-ac', () => { if (K.s.ayar.pin) { pinModu = true; pinGiris = ''; pinHata = ''; K.kilitCiz(); } else ac(); });
    K.eylem('kilit-tus', x => {
        if (x === 'p') return ac();
        const kalan = Math.ceil((pinBekle - Date.now()) / 1000);
        if (kalan > 0) { pinHata = `Çok fazla yanlış deneme. ${kalan} saniye bekleyin.`; pinGuncelle(); return; }
        pinHata = '';
        if (x === 's') pinGiris = pinGiris.slice(0, -1); else if (pinGiris.length < 6) pinGiris += x;
        if (pinGiris.length === 6) { if (pinGiris === K.s.ayar.pin) { pinYanlis = 0; return ac(); }
            pinGiris = ''; pinYanlis += 1; K.titret(120);
            if (pinYanlis % 5 === 0) { pinBekle = Date.now() + 30000; pinHata = 'Çok fazla yanlış deneme. 30 saniye bekleyin.'; } else pinHata = `PIN yanlış. ${5 - (pinYanlis % 5)} deneme hakkınız kaldı.`;
        }
        pinGuncelle();
    });

    /* ---------- Bakıcıdan gelen hatırlatma ---------- */
    K.bakiciHatirlat = () => {
        const d = K.dozlar(K.bugun()).find(K.acikMi), b = K.s.bakicilar[0], gizli = K.s.ayar.adGizle && K.kilitli;
        if (!d || !b) { K.snack(b ? 'Bekleyen doz yok, hatırlatılacak bir şey kalmadı.' : 'Sizi izleyen bir yakınınız yok.'); return; }
        K.melodiCal('crystal_bell');
        K.eylem('bh-al', async () => { K.sheetKapat(true); const r = await K.al(d.k); if (r) K.snack(`Alındı. ${b.ad.split(' ')[0]} haber aldı.`, { eylem: 'Geri al', sure: 10, fn: () => { K.dozGeriAl(r); K.yenile(); } }); });
        K.eylem('bh-sonra', () => { K.sheetKapat(true); K.ertele(d.k, 10); });
        K.sheet({ kilitli: true, dikey: true, baslik: `${b.ad.split(' ')[0]} hatırlatıyor`, icerik: `<div style="display:flex;gap:14px;align-items:center;padding:0 22px 16px">${P.avatar(b.ad, 64)}<div style="font-size:var(--y19);font-weight:600">“Lütfen ilacınızı almayı unutmayın.”<div class="ikincil-yazi" style="font-weight:400">${kac(b.yakinlik)}, şimdi gönderdi</div></div></div>${P.grup(P.satir({ on: gizli ? P.ikon('hap', 28) : P.hapKutu(d.ilac, 52), ad: gizli ? 'İlaç zamanı' : `${d.ilac.ad} ${d.ilac.guc}`, alt: `${d.saat} dozu`, sag: P.durumEtiketi(d.durum) }))}`, alt: `${P.dugme('Şimdi aldım', { e: 'bh-al', ikon: 'tik', sinif: 'buyuk' })}${P.dugme('10 dakika sonra hatırlat', { tur: 'ikincil', e: 'bh-sonra' })}${P.dugme('Kapat', { tur: 'metin', e: 'sheet-kapat' })}` });
    };
})();
