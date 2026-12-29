/* Takvim: hafta kutusu, ay kutusu, rapor; vital kaydı ve doktor raporu */
(function () {
    const K = window.K, P = window.P, kac = K.kac;
    const D = { gorunum: 'hafta', gun: null, haftaKay: 0, ayKay: 0, donem: 30 };

    const haftaGunleri = kay => { const b = K.tarihten(K.bugun()); const pzt = (b.getDay() + 6) % 7; const ilk = K.gunEkle(K.bugun(), -pzt + kay * 7); return Array.from({ length: 7 }, (_, i) => K.gunEkle(ilk, i)); };
    const gezin = (e, baslik, ileriKapali) => `<div style="display:flex;align-items:center;gap:8px;padding:0 0 10px"><button class="ikon-dugme" data-e="${e}" data-x="-1" aria-label="Önceki">${P.ikon('geri')}</button><h2 style="flex:1;text-align:center;font-size:var(--y19)">${baslik}</h2><button class="ikon-dugme" data-e="${e}" data-x="1" aria-label="Sonraki" ${ileriKapali ? 'disabled style="opacity:.35"' : ''}>${P.ikon('ileri')}</button></div>`;

    const belirtiler = v => [].concat(v.belirti || []).filter(Boolean);
    /* Ölçüm cümlesi: birimle birlikte, ekranda ve raporda aynı */
    const olcumYazi = v => [v.buyuk && v.kucuk && `Tansiyon ${v.buyuk}/${v.kucuk} mmHg`, v.nabiz && `nabız ${v.nabiz} atım/dakika`, v.seker && `şeker ${v.seker} mg/dL`, ...belirtiler(v).map(b => b.toLocaleLowerCase('tr'))].filter(Boolean).join(', ');

    const gunOzeti = t => {
        const ds = K.dozlar(t), b = K.bugun();
        if (!ds.length) return P.bolum(K.tarihYaz(t)) + `<div class="ic ikincil-yazi" style="padding-bottom:8px">Bu gün için doz kaydı yok.</div>`;
        const al = ds.filter(d => d.durum === 'alindi').length;
        return P.bolum(`${K.tarihYaz(t)}${t === b ? ', bugün' : ''}`, t > b ? `${ds.length} doz planlı` : `${al} / ${ds.length} alındı`) + P.grup(ds.map(d => P.satir({ on: P.hapKutu(d.ilac, 44), ad: `${d.ilac.ad}${d.ilac.guc ? ' ' + d.ilac.guc : ''}`, alt: `${d.saat}${d.kayit && d.kayit.neden ? `, ${(K.ATLAMA.find(a => a[0] === d.kayit.neden) || [, ''])[1].toLocaleLowerCase('tr')}` : ''}`, sag: P.durumEtiketi(d.durum, P.dozDurumYazi(d)), e: 'doz', x: d.k, ok: false })));
    };
    const anahtarlar = `<div style="display:flex;flex-wrap:wrap;gap:8px 16px;padding:14px 4px 0;font-size:var(--y14);color:var(--murekkep2)">${[['alindi', 'alındı', P.ikon('tik', 13)], ['kacti', 'kaçtı', '!'], ['atlandi', 'atlandı', '–'], ['bekliyor', 'bekliyor', '']].map(([c, y, i]) => `<span style="display:flex;align-items:center;gap:6px"><i class="hk ${c}" style="width:22px;border-radius:6px;font-size:12px;font-style:normal">${i}</i>${y}</span>`).join('')}</div>`;

    function rapor() {
        const u = K.uyum(D.donem), once = K.uyum(D.donem, K.gunEkle(K.bugun(), -D.donem));
        if (!u.toplam) return P.bos('Rapor için kayıt gerekiyor', 'Birkaç gün dozlarınızı işaretleyin; hangi vaktin zorladığını burada görürsünüz.');
        const oran = x => (x ? Math.round((x.alindi / x.toplam) * 100) : 0);
        const dl = K.DILIMLER.filter(d => u.dilim[d.id]).map(d => ({ ...d, y: oran(u.dilim[d.id]), x: u.dilim[d.id] }));
        /* Zayıf vakit yalnız gerçekten kaçan dozlara bakar; bilerek atlanan doz buraya girmez */
        const kacSira = [...dl].sort((a, b) => b.x.kacti - a.x.kacti || a.y - b.y), zayif = kacSira[0];
        const tekZayif = zayif.x.kacti > (kacSira[1] ? kacSira[1].x.kacti : 0) && zayif.y < 92;
        const fark = once.toplam && D.donem < 90 ? u.yuzde - once.yuzde : null;
        const cumle = u.yuzde === 100 ? 'Bu dönemde hiç doz kaçmadı.' : !u.kacti ? 'Kaçan doz yok, yalnız atlanan dozlar var.' : tekZayif ? `En çok ${zayif.ad.toLocaleLowerCase('tr')} dozları kaçıyor.` : 'Kaçan dozlar günün vakitlerine dağılmış.';
        /* Haftalık sütunlar: son haftalar, tek renk */
        const n = D.donem === 7 ? 7 : D.donem === 30 ? 4 : 12;
        const sut = Array.from({ length: n }, (_, i) => { const geri = n - 1 - i; if (D.donem === 7) { const t = K.gunEkle(K.bugun(), -geri); const g = u.gun[t]; return { ad: K.GUNKISA[K.tarihten(t).getDay()], y: g ? oran(g) : null, uz: K.tarihYaz(t) }; } const bit = K.gunEkle(K.bugun(), -geri * 7); const h = K.uyum(7, bit); const bd = K.tarihten(K.gunEkle(bit, -6)); return { ad: `${bd.getDate()}.${bd.getMonth() + 1}`, y: h.yuzde, uz: `${K.tarihYaz(K.gunEkle(bit, -6), false)} haftası` }; });
        const enAz = Math.min(...sut.filter(s => s.y != null).map(s => s.y));
        return `<div class="ic" style="padding-top:4px"><div style="display:flex;align-items:flex-end;gap:14px"><span class="sayi" style="font-size:calc(66px*min(var(--o),1.2));font-weight:700;line-height:.95;letter-spacing:-.04em">%${u.yuzde}</span><span style="padding-bottom:5px;font-weight:600">${u.toplam} dozdan ${u.alindi} tanesi alındı${fark ? `<span class="ikincil-yazi" style="display:block;font-weight:400">Önceki ${D.donem} güne göre ${Math.abs(fark)} puan ${fark > 0 ? 'yüksek' : 'düşük'}</span>` : ''}</span></div><p style="font-size:var(--y19);font-weight:600;margin-top:12px">${cumle}</p></div>
        ${P.bolum('Vakte göre')}<div class="grup"><div class="satir-ek">${dl.map(d => P.cubuk(d.ad, d.y, `%${d.y}, ${d.x.toplam - d.x.alindi} eksik`, tekZayif && d.id === zayif.id)).join('')}</div>${tekZayif ? P.satir({ ikon: 'saat', ad: `${zayif.ad} alarmını gözden geçirin`, alt: 'Saati değiştirmek isterseniz önce doktorunuza ya da eczacınıza sorun.', e: 'sekme', x: 'ilaclar' }) : ''}</div>
        ${P.bolum(D.donem === 7 ? 'Güne göre' : 'Haftaya göre')}<div class="grup"><div class="satir-ek"><div style="display:grid;grid-template-columns:repeat(${n},1fr);gap:${n > 7 ? 5 : 10}px;align-items:end;height:148px" role="img" aria-label="${sut.map(s => `${s.uz} yüzde ${s.y == null ? 'yok' : s.y}`).join(', ')}">${sut.map((s, i) => `<div title="${s.uz}: ${s.y == null ? 'kayıt yok' : '%' + s.y}" style="display:grid;align-content:end;height:100%;text-align:center;font-size:var(--y12)"><span class="sayi" style="font-weight:700">${s.y != null && (n <= 7 || s.y === enAz || i === n - 1) ? s.y : ''}</span><i style="display:block;height:${s.y == null ? 2 : Math.max(4, s.y)}px;background:${s.y == null ? 'var(--cizgi)' : 'var(--vurgu)'};border-radius:4px 4px 0 0"></i></div>`).join('')}</div><div style="display:grid;grid-template-columns:repeat(${n},1fr);gap:${n > 7 ? 5 : 10}px;border-top:1px solid var(--halka);padding-top:5px;font-size:var(--y12);color:var(--murekkep2);text-align:center" class="sayi">${sut.map((s, i) => `<span>${n <= 7 || i % 3 === 0 || i === n - 1 ? s.ad : ''}</span>`).join('')}</div></div></div>
        ${P.bolum('İlaca göre')}<div class="grup"><div class="satir-ek">${K.s.ilaclar.filter(i => u.ilac[i.id]).map(i => ({ i, y: oran(u.ilac[i.id]), x: u.ilac[i.id] })).sort((a, b) => a.y - b.y).map(o => P.cubuk(o.i.ad, o.y, `%${o.y}, ${o.x.alindi}/${o.x.toplam}`)).join('')}</div></div>`;
    }
    const seriYazi = () => { const n = K.seri(); return n > 1 ? `<div class="ic ikincil-yazi" style="padding-bottom:8px">${n} gündür kutunuz tam.</div>` : ''; };

    K.ekran('takvim', {
        sekme: 'takvim', canli: true,
        ciz() {
            /* Gün dönünce bugünü seçmiş olan kişi yeni güne geçer; başka gün seçtiyse yerinde kalır */
            if (D.bugunGun !== K.bugun()) { if (!D.gun || D.gun === D.bugunGun) D.gun = K.bugun(); D.bugunGun = K.bugun(); }
            const gunler = haftaGunleri(D.haftaKay), sim = K.simdi(), ay = new Date(sim.getFullYear(), sim.getMonth() + D.ayKay, 1);
            const ilk = K.tarihten(gunler[0]), son = K.tarihten(gunler[6]);
            const aralik = ilk.getMonth() === son.getMonth() ? `${ilk.getDate()}–${son.getDate()} ${K.AYLAR[son.getMonth()]}` : `${ilk.getDate()} ${K.AYLAR[ilk.getMonth()].slice(0, 3)} – ${son.getDate()} ${K.AYLAR[son.getMonth()].slice(0, 3)}`;
            return `${P.ust('Takvim', { geri: false, sag: P.ikonDugme('belge', 'Doktor raporu', { e: 'git', x: 'rapor' }) })}${P.segment([['hafta', 'Hafta'], ['ay', 'Ay'], ['rapor', 'Rapor']], D.gorunum, 'takvim-gorunum')}
            ${D.gorunum === 'hafta' ? `<div class="ic" style="padding:0 16px">${gezin('hafta-git', D.haftaKay === 0 ? 'Bu hafta' : aralik, D.haftaKay >= 1)}${P.haftaKutu(gunler, { secili: D.gun })}${anahtarlar}</div><div class="bosluk"></div>${seriYazi()}${gunOzeti(D.gun)}` : ''}
            ${D.gorunum === 'ay' ? `<div class="ic" style="padding:0 14px">${gezin('ay-git', `${K.AYLAR[ay.getMonth()]} ${ay.getFullYear()}`, D.ayKay >= 1)}${P.ayKutu(ay.getFullYear(), ay.getMonth(), D.gun)}<p class="ikincil-yazi" style="padding:12px 4px 0">Her gün dört gözlü bir kutu: üstte sabah ve öğle, altta akşam ve gece.</p>${anahtarlar}</div>${gunOzeti(D.gun)}` : ''}
            ${D.gorunum === 'rapor' ? `<div style="padding:0 0 14px">${P.cipler([[7, '7 gün'], [30, '30 gün'], [90, '90 gün']], D.donem, 'donem', { yatay: true, ad: 'Dönem' })}</div>${rapor()}${P.bolum('Ölçümler')}${P.grup([...K.s.vital.slice(0, 2).map(v => P.satir({ ikon: 'nabiz', ad: olcumYazi(v), alt: `${K.tarihYaz(K.gunAnahtari(new Date(v.t)), false)} ${K.saatYaz(new Date(v.t))}` })), P.satir({ ikon: 'arti', ad: 'Ölçüm ya da belirti ekle', e: 'vital-ekle' })])}<div class="ic dugmeler dikey" style="padding-top:20px">${P.dugme('Doktor raporu hazırla', { e: 'git', x: 'rapor', ikon: 'belge' })}${P.dugme('Özeti WhatsApp ile paylaş', { tur: 'ikincil', e: 'ozet-paylas', ikon: 'paylas' })}</div>` : ''}`;
        },
    });
    K.eylem({
        'takvim-gorunum': x => { D.gorunum = x; K.ciz(); },
        'gun-sec': x => { D.gun = x; K.ciz(); },
        'hafta-git': x => { D.haftaKay += +x; D.gun = D.haftaKay === 0 ? K.bugun() : haftaGunleri(D.haftaKay)[0]; K.ciz(); },
        'ay-git': x => { D.ayKay += +x; K.ciz(); },
        donem: x => { D.donem = +x; K.ciz(); },
        'takvim-ac': x => { D.gorunum = x; K.sekme('takvim'); },
        'ozet-paylas': () => {
            const u = K.uyum(D.donem);
            K.sheet({ baslik: 'WhatsApp özeti', icerik: `<p>Kime göndereceğinizi WhatsApp’ta seçersiniz.</p><div class="grup"><div class="satir-ek" style="white-space:pre-line">${kac(`${K.s.kullanici.ad || 'İlaç takibim'}, son ${D.donem} gün\nAlınan doz: ${u.alindi} / ${u.toplam} (%${u.yuzde})\nKaçan: ${u.kacti}, atlanan: ${u.atlandi}`)}</div></div><div style="height:10px"></div>`, alt: P.dugme("WhatsApp'ı aç", { e: 'demo-dis', x: 'WhatsApp' }) });
        },
        'demo-dis': x => { K.sheetKapat(true); K.snack(`Gerçek uygulamada burada ${x} açılır.`); },
        'vital-ekle': () => {
            const v = { buyuk: '', kucuk: '', nabiz: '', seker: '', belirti: [], siddet: 0 };
            const B = ['Baş ağrısı', 'Baş dönmesi', 'Mide bulantısı', 'Halsizlik', 'Çarpıntı', 'Uykusuzluk'];
            for (const a of ['buyuk', 'kucuk', 'nabiz', 'seker']) K.eylem('v-' + a, x => { v[a] = x.replace(/\D/g, ''); });
            K.eylem('v-belirti', x => { v.belirti = v.belirti.includes(x) ? v.belirti.filter(b => b !== x) : [...v.belirti, x]; K.sheetCiz(); });
            K.eylem('v-kaydet', () => {
                if (!v.buyuk && !v.kucuk && !v.nabiz && !v.seker && !v.belirti.length) { K.snack('En az bir değer yazın ya da belirti seçin.'); return; }
                if (!!v.buyuk !== !!v.kucuk) { K.snack('Tansiyon için iki değeri de yazın.'); return; }
                if (['buyuk', 'kucuk', 'nabiz', 'seker'].some(a => v[a] !== '' && !+v[a]) || +v.buyuk < +v.kucuk) { K.snack('Değerleri kontrol edin.'); return; }
                K.s.vital.unshift({ id: 'v' + Date.now(), t: K.simdi().toISOString(), buyuk: +v.buyuk || null, kucuk: +v.kucuk || null, nabiz: +v.nabiz || null, seker: +v.seker || null, belirti: [...v.belirti], siddet: 0, not: '' });
                K.sheetKapat(true); K.yenile(); K.snack('Kaydedildi. Doktor raporuna eklenir.');
            });
            K.sheet({ baslik: 'Ölçüm ya da belirti', icerik: () => `<div class="ic"><div style="display:grid;grid-template-columns:1fr 1fr;gap:0 12px">${P.alan('Büyük tansiyon (mmHg)', 'v1', v.buyuk, { g: 'v-buyuk', kip: 'numeric', enCok: 3, yer: '128' })}${P.alan('Küçük tansiyon (mmHg)', 'v2', v.kucuk, { g: 'v-kucuk', kip: 'numeric', enCok: 3, yer: '82' })}${P.alan('Nabız (atım/dakika)', 'v3', v.nabiz, { g: 'v-nabiz', kip: 'numeric', enCok: 3, yer: '71' })}${P.alan('Şeker (mg/dL)', 'v4', v.seker, { g: 'v-seker', kip: 'numeric', enCok: 3, yer: '118' })}</div><div style="font-weight:600;font-size:var(--y15);margin-bottom:8px">Belirti</div><div class="cipler">${B.map(b => P.cip(b, v.belirti.includes(b), { e: 'v-belirti', x: b, coklu: true })).join('')}</div><p class="ikincil-yazi" style="padding:14px 0 4px">Bu kayıtlar teşhis koymaz. Kendinizi kötü hissediyorsanız 112’yi arayın.</p></div>`, alt: P.dugme('Kaydet', { e: 'v-kaydet' }) });
        },
    });

    /* Doktor raporu: kâğıt önizleme */
    let raporGun = 30;
    K.ekran('rapor', {
        altli: true,
        ciz() {
            const u = K.uyum(raporGun), bas = K.gunEkle(K.bugun(), -(raporGun - 1)), k = K.s.kimlik;
            /* Sayılarla aynı kaynak: kayıtlar ve bugünün henüz kayda geçmemiş kaçan dozları */
            const kacan = [...Object.entries(K.s.kayit).filter(([a, r]) => r.d !== 'alindi' && a.split('|')[1] >= bas && K.ilac(a.split('|')[0])).map(([a, r]) => { const [id, t, s] = a.split('|'); return { ad: K.ilac(id).ad, t, s, r }; }),
                ...K.dozlar(K.bugun()).filter(d => !d.kayit && d.durum === 'kacti').map(d => ({ ad: d.ilac.ad, t: d.tarih, s: d.saat, r: { d: 'kacti' } }))].sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : a.s < b.s ? 1 : -1));
            const neden = r => (r.neden && (K.ATLAMA.find(x => x[0] === r.neden) || [])[1]) || '';
            const sat = (a, b) => `<div style="display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid #d5dbd9"><span>${a}</span><b style="text-align:right">${b}</b></div>`;
            return `${P.ust('Doktor raporu', { alt: 'Doktorunuza ya da eczacınıza verin' })}<div style="padding:6px 0 14px">${P.cipler([[7, 'Son 7 gün'], [30, 'Son 30 gün'], [90, 'Son 90 gün']], raporGun, 'rapor-gun', { yatay: true, ad: 'Rapor dönemi' })}</div>
            <article style="margin:0 16px;background:#fff;color:#10201d;padding:22px 20px;border-radius:4px;font-size:15px;line-height:1.4;box-shadow:0 1px 0 rgba(0,0,0,.2)"><h2 style="font-size:20px">İlaç kullanım raporu</h2><p style="color:#44544f;margin-bottom:14px">${kac(K.s.kullanici.ad)}, ${K.tarihYaz(bas, false)} – ${K.tarihYaz(K.bugun(), false)}</p>
            ${sat('Alınan doz', u.toplam ? `${u.alindi} / ${u.toplam} (%${u.yuzde})` : 'Kayıt yok')}${sat('Kaçan', u.kacti)}${sat('Atlanan', u.atlandi)}${k.alerji ? sat('Alerji', kac(k.alerji)) : ''}
            <h3 style="font-size:16px;margin:18px 0 4px">Kullandığı ilaçlar</h3>${K.s.ilaclar.filter(i => i.aktif).map(i => sat(`${kac(i.ad)}<br><span style="font-weight:400;color:#44544f;font-size:14px">${kac(K.dozYaz(i))}</span>`, `${i.saatler.join(', ')}`)).join('')}
            <h3 style="font-size:16px;margin:18px 0 4px">Kaçan ve atlanan dozlar</h3>${kacan.slice(0, 8).map(x => sat(`${K.tarihYaz(x.t, false)} ${x.s}, ${kac(x.ad)}${neden(x.r) || x.r.not ? `<br><span style="font-weight:400;color:#44544f;font-size:14px">${[neden(x.r), x.r.not && kac(x.r.not)].filter(Boolean).join(': ')}</span>` : ''}`, K.DURUM[x.r.d])).join('') || '<p>Yok</p>'}${kacan.length > 8 ? `<p style="color:#44544f;margin-top:6px">ve ${kacan.length - 8} kayıt daha</p>` : ''}
            ${K.s.vital.length ? `<h3 style="font-size:16px;margin:18px 0 4px">Ölçümler</h3>${K.s.vital.slice(0, 5).map(v => sat(K.tarihYaz(K.gunAnahtari(new Date(v.t)), false), kac(olcumYazi(v)))).join('')}` : ''}<p style="color:#44544f;margin-top:16px;font-size:14px">Kullanıcının kendi işaretlemelerinden oluşur, tıbbi değerlendirme içermez.</p></article><div style="height:20px"></div>`;
        },
        alt: () => P.dugme("PDF’i paylaş", { e: 'demo-dis', x: 'telefonun paylaşma menüsü', ikon: 'paylas' }),
    });
    K.eylem('rapor-gun', x => { raporGun = +x; K.ciz(); });
    K.sifirlaninca = (K.sifirlaninca || []).concat(() => { Object.assign(D, { gorunum: 'hafta', gun: null, haftaKay: 0, ayKay: 0, donem: 30, bugunGun: null }); raporGun = 30; });
})();
