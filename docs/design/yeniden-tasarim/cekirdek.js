/* Demo motoru: saat, doz durumu, alarm, stok, geri alma, gezinme.
   Bütün veriler örnektir ve yalnız bu tarayıcıda (localStorage) durur. */
(function () {
    const K = (window.K = {});
    const ANAHTAR = 'ilac-kutu-demo-3';
    const DK = 60000;
    const GUN = 86400000;

    /* ---------- Yardımcılar ---------- */
    const iki = n => String(n).padStart(2, '0');
    K.iki = iki;
    K.kac = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    K.gunAnahtari = d => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
    K.tarihten = a => { const [y, m, g] = a.split('-').map(Number); return new Date(y, m - 1, g, 12); };
    K.gunEkle = (a, n) => { const d = K.tarihten(a); d.setDate(d.getDate() + n); return K.gunAnahtari(d); };
    K.saatDk = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
    K.dkSaat = n => `${iki(Math.floor((((n % 1440) + 1440) % 1440) / 60))}:${iki(((n % 60) + 60) % 60)}`;
    K.saatYaz = d => `${iki(d.getHours())}:${iki(d.getMinutes())}`;
    K.GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    K.GUNKISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    K.AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
    K.tarihYaz = (a, gunlu = true) => { const d = K.tarihten(a); return `${d.getDate()} ${K.AYLAR[d.getMonth()]}${gunlu ? ' ' + K.GUNLER[d.getDay()] : ''}`; };
    K.sureYaz = dk => { dk = Math.round(Math.abs(dk)); if (dk < 60) return `${dk} dakika`; if (dk >= 2880) return `${Math.floor(dk / 1440)} gün`; const s = Math.floor(dk / 60), k = dk % 60; return k ? `${s} saat ${k} dakika` : `${s} saat`; };
    /* Ondalık Türkçe yazılır: 1,5. Yarım tablet "yarım" diye yazılır. */
    K.sayiYaz = n => String(Math.round(n * 100) / 100).replace('.', ',');
    K.adetYaz = n => (n === 0.5 ? 'yarım' : K.sayiYaz(n));
    /* Aramada ve eşleştirmede harf katlama: ASPIRIN, aspirin ve Aspirın aynı sayılır */
    K.kat = s => String(s == null ? '' : s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim();
    K.gunFark = (a, b) => Math.round((K.tarihten(b) - K.tarihten(a)) / GUN);

    K.DILIMLER = [
        { id: 'sabah', ad: 'Sabah', bas: 0 },
        { id: 'ogle', ad: 'Öğle', bas: 720 },
        { id: 'aksam', ad: 'Akşam', bas: 1020 },
        { id: 'gece', ad: 'Gece', bas: 1260 },
    ];
    K.dilim = saat => { const n = K.saatDk(saat); return n >= 1260 ? 'gece' : n >= 1020 ? 'aksam' : n >= 720 ? 'ogle' : 'sabah'; };
    K.DURUM = {
        alindi: 'Alındı', atlandi: 'Atlandı', kacti: 'Kaçtı', bekliyor: 'Bekliyor',
        simdi: 'Şimdi', gecikti: 'Gecikti', ertelendi: 'Ertelendi', gelecek: 'Bekliyor', yok: 'Doz yok', kismi: 'Bir kısmı alındı',
    };
    K.TALIMAT = { before_meal: 'Yemekten önce', after_meal: 'Yemekten sonra', with_meal: 'Yemekle birlikte', empty_stomach: 'Aç karnına', before_sleep: 'Yatmadan önce', any_time: 'Herhangi bir zaman' };
    K.BIRIM = { tablet: 'tablet', kapsul: 'kapsül', damla: 'damla', surup: 'ölçek', igne: 'doz', krem: 'uygulama', sprey: 'püskürtme', inhaler: 'nefes', sase: 'saşe', flaster: 'flaster', fitil: 'fitil', diger: 'doz' };

    /* Uyanma ve uyku saatinden dört göz için önerilen saat. Her öneri kendi gözünün saat aralığında kalır. */
    K.vakitHesapla = (uyanma = '08:00', uyku = '23:00') => {
        const w = K.saatDk(uyanma), u = K.saatDk(uyku), s = u <= w ? u + 1440 : u, ara = s - w;
        const sig = (n, a, b) => K.dkSaat(Math.min(b, Math.max(a, Math.round(n / 30) * 30)));
        return { sabah: sig(w, 300, 690), ogle: sig(w + ara * 0.38, 720, 990), aksam: sig(w + ara * 0.7, 1020, 1230), gece: sig(s - 60, 1260, 1410) };
    };
    K.gunDuzeniSorunu = (uyanma, uyku) => { const f = (K.saatDk(uyku) - K.saatDk(uyanma) + 1440) % 1440; return !f ? 'Uyanma ve uyku saati aynı olamaz.' : f < 360 ? 'Uyanma ile uyku arasında en az 6 saat olmalı.' : null; };

    /* ---------- Saat ---------- */
    K.simdi = () => new Date(Date.now() + K.s.kayma);
    K.bugun = () => K.gunAnahtari(K.simdi());
    K.simdiDk = () => { const d = K.simdi(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };

    /* ---------- Durum ---------- */
    K.kaydet = () => { K.s.sonSim = Date.now() + K.s.kayma; try { localStorage.setItem(ANAHTAR, JSON.stringify(K.s)); } catch (e) { /* depolama kapalı: demo yine çalışır */ } };
    K.yenile = () => { K.kaydet(); K.ciz(); };
    K.yukle = () => {
        let v = null;
        try { v = JSON.parse(localStorage.getItem(ANAHTAR)); } catch (e) { v = null; }
        if (v && v.surum === K.SURUM) { K.s = v; K.s.kayma = v.sonSim - Date.now(); }
        else K.sifirla('dolu');
    };
    K.sifirla = tur => { K.s = K.ornekVeri(tur); K.alarmDurum = null; K.kaydet(); };

    K.ilac = id => K.s.ilaclar.find(i => i.id === id);
    K.dozYaz = i => `${i.guc ? i.guc + ', ' : ''}${K.adetYaz(i.adet)} ${K.BIRIM[i.form] || 'doz'}`;
    K.gunlukAdet = i => i.saatler.length * (i.takvim && i.takvim.tur === 'gunler' ? i.takvim.gunler.length / 7 : i.takvim && i.takvim.tur === 'aralik' ? 1 / i.takvim.aralik : i.takvim && i.takvim.tur === 'kur' ? i.takvim.al / (i.takvim.al + i.takvim.ara) : 1) * i.adet;
    K.stokGun = i => (i.stokAcik && K.gunlukAdet(i) ? Math.floor(i.stok / Math.max(0.01, K.gunlukAdet(i))) : null);
    K.stokAz = i => i.stokAcik && i.aktif && i.stok <= i.esik;

    K.gunUyar = (i, tarih) => {
        if (tarih < i.baslangic || (i.bitis && tarih > i.bitis)) return false;
        const t = i.takvim || { tur: 'hergun' };
        if (t.tur === 'gunler') return t.gunler.includes(K.tarihten(tarih).getDay());
        const fark = Math.round((K.tarihten(tarih) - K.tarihten(i.baslangic)) / GUN);
        if (t.tur === 'aralik') return fark % t.aralik === 0;
        if (t.tur === 'kur') return fark % (t.al + t.ara) < t.al;
        return true;
    };

    /* Eklendiği günün, eklenmeden önceki saatleri plan sayılmaz (i.ilkDk): uygulama o dozu bilmez, "atlandı" diye yazmaz */
    K.planli = (i, tarih, saat) => K.gunUyar(i, tarih) && !(tarih === i.baslangic && i.ilkDk != null && K.saatDk(saat) < i.ilkDk);
    /* Bir günün dozları. Geçmiş günlerde kayıtlar, bugün ve gelecekte plan esas alınır. */
    K.dozlar = tarih => {
        const bugun = K.bugun();
        const liste = [];
        if (tarih < bugun) {
            for (const [k, r] of Object.entries(K.s.kayit)) {
                const [id, t, saat] = k.split('|');
                const ilac = t === tarih && K.ilac(id);
                if (ilac) liste.push({ k, ilac, tarih, saat, dilim: K.dilim(saat), kayit: r, durum: r.d });
            }
            /* Gece yarısını aşan, hâlâ beklenen dozlar */
            for (const k of Object.keys(K.s.ertele)) { const [id, t, saat] = k.split('|'); const ilac = t === tarih && !K.s.kayit[k] && K.ilac(id); if (ilac) liste.push({ k, ilac, tarih, saat, dilim: K.dilim(saat), kayit: null, durum: K.durumu(k, tarih, saat) }); }
        } else {
            for (const ilac of K.s.ilaclar) {
                if (!ilac.aktif || !K.gunUyar(ilac, tarih)) continue;
                for (const saat of ilac.saatler) {
                    if (!K.planli(ilac, tarih, saat)) continue;
                    const k = `${ilac.id}|${tarih}|${saat}`;
                    liste.push({ k, ilac, tarih, saat, dilim: K.dilim(saat), kayit: K.s.kayit[k] || null, durum: K.durumu(k, tarih, saat) });
                }
            }
            /* Planı sonradan değişen ya da duraklatılan ilacın bugün kaydedilmiş dozu listeden kaybolmaz */
            if (tarih === bugun) for (const [k, r] of Object.entries(K.s.kayit)) { const [id, t, saat] = k.split('|'); const ilac = t === bugun && r.d !== 'kacti' && K.ilac(id); if (ilac && !liste.some(x => x.k === k)) liste.push({ k, ilac, tarih, saat, dilim: K.dilim(saat), kayit: r, durum: r.d }); }
        }
        return liste.sort((a, b) => (a.saat < b.saat ? -1 : a.saat > b.saat ? 1 : a.ilac.ad.localeCompare(b.ilac.ad, 'tr')));
    };
    K.durumu = (k, tarih, saat) => {
        const r = K.s.kayit[k];
        if (r) return r.d;
        if (tarih > K.bugun()) return 'gelecek';
        const e = K.s.ertele[k];
        const an = K.simdiDk() + 1440 * K.gunFark(tarih, K.bugun());
        if (e && e.dk > an) return 'ertelendi';
        const fark = an - (e ? e.dk : K.saatDk(saat));
        if (fark > 60) return 'kacti';
        if (fark > 5) return 'gecikti';
        if (fark >= -2) return 'simdi';
        return 'bekliyor';
    };
    K.dozBul = k => { const t = k.split('|')[1]; return K.dozlar(t).find(d => d.k === k); };
    K.acikMi = d => !['alindi', 'atlandi'].includes(d.durum);
    /* Bugünün dakikası cinsinden hedef; dünden kalan ertelenmiş doz için gün farkı düşülür */
    K.hedefDk = d => (K.s.ertele[d.k] ? K.s.ertele[d.k].dk : K.saatDk(d.saat)) - 1440 * Math.max(0, K.gunFark(d.tarih, K.bugun()));
    K.dundenKalan = () => [...new Set(Object.keys(K.s.ertele).map(k => k.split('|')[1]))].filter(t => t < K.bugun()).flatMap(t => K.dozlar(t)).filter(d => !d.kayit);
    /* Saat değişince bugünün kaydı ve ertelemesi yeni saate taşınır */
    K.saatTasi = (id, eski, yeni) => {
        const b = K.bugun(), cikan = eski.filter(x => !yeni.includes(x)).sort(), giren = yeni.filter(x => !eski.includes(x)).sort();
        cikan.forEach((x, n) => { if (!giren[n]) { delete K.s.ertele[`${id}|${b}|${x}`]; return; } for (const kap of [K.s.kayit, K.s.ertele]) { const a = `${id}|${b}|${x}`; if (kap[a] && kap === K.s.kayit) { kap[`${id}|${b}|${giren[n]}`] = kap[a]; } delete kap[a]; } });
    };

    /* Dört gözün özet durumu */
    K.gozler = (tarih, dozlar = K.dozlar(tarih)) => K.DILIMLER.map(dl => {
        const ds = dozlar.filter(d => d.dilim === dl.id);
        const say = x => ds.filter(d => d.durum === x).length;
        let durum = 'yok';
        if (ds.length) {
            if (say('alindi') === ds.length) durum = 'alindi';
            else if (say('kacti')) durum = 'kacti';
            else if (say('atlandi') === ds.length) durum = 'atlandi';
            else {
                const acik = ds.find(K.acikMi);
                durum = acik ? acik.durum : 'kismi';
            }
        }
        return { ...dl, dozlar: ds, durum, alinan: say('alindi'), toplam: ds.length };
    });

    /* Sıradaki doz grubu: aynı saatteki bütün açık dozlar birlikte */
    K.siradaki = () => {
        const acik = [...K.dundenKalan(), ...K.dozlar(K.bugun())].filter(d => K.acikMi(d) && d.durum !== 'kacti').sort((a, b) => K.hedefDk(a) - K.hedefDk(b));
        if (!acik.length) return null;
        const dk = K.hedefDk(acik[0]);
        return { dk, saat: K.dkSaat(dk), dozlar: acik.filter(d => K.hedefDk(d) === dk) };
    };
    K.yarinIlk = () => { const y = K.gunEkle(K.bugun(), 1); const d = K.dozlar(y); return d.length ? { saat: d[0].saat, dozlar: d.filter(x => x.saat === d[0].saat) } : null; };
    K.goreli = dk => { const f = dk - Math.floor(K.simdiDk()); if (Math.abs(f) <= 2) return 'Şimdi'; if (Math.abs(f) >= 180) return `${Math.round(Math.abs(f) / 60)} saat ${f > 0 ? 'sonra' : 'geçti'}`; return f > 0 ? `${K.sureYaz(f)} sonra` : `${K.sureYaz(f)} geçti`; };
    K.sonAlinis = id => {
        let en = null;
        for (const [k, r] of Object.entries(K.s.kayit)) if (r.d === 'alindi' && k.startsWith(id + '|') && (!en || r.t > en)) en = r.t;
        if (!en) return null;
        const d = new Date(en), a = K.gunAnahtari(d);
        const gun = a === K.bugun() ? 'bugün' : a === K.gunEkle(K.bugun(), -1) ? 'dün' : K.tarihYaz(a, false);
        return `${gun} ${K.saatYaz(d)}`;
    };
    /* Uyum: sonuçlanmış dozlar üzerinden. { alindi, toplam, yuzde, dilim:{}, ilac:{} } */
    K.uyum = (gunSayisi, bitis = K.bugun()) => {
        const bas = K.gunEkle(bitis, -(gunSayisi - 1));
        const o = { alindi: 0, atlandi: 0, kacti: 0, toplam: 0, dilim: {}, ilac: {}, gun: {} };
        const ekle = (id, t, saat, d) => {
            if (!K.ilac(id)) return;
            o.toplam++; o[d]++;
            for (const [kap, an] of [[o.dilim, K.dilim(saat)], [o.ilac, id], [o.gun, t]]) { const x = (kap[an] = kap[an] || { alindi: 0, atlandi: 0, kacti: 0, toplam: 0 }); x.toplam++; x[d]++; }
        };
        for (const [k, r] of Object.entries(K.s.kayit)) { const [id, t, saat] = k.split('|'); if (t >= bas && t <= bitis) ekle(id, t, saat, r.d); }
        if (bitis === K.bugun()) for (const d of K.dozlar(bitis)) if (!d.kayit && d.durum === 'kacti') ekle(d.ilac.id, bitis, d.saat, 'kacti');
        o.yuzde = o.toplam ? Math.round((o.alindi / o.toplam) * 100) : null;
        return o;
    };
    K.seri = () => {
        let n = 0, t = K.gunEkle(K.bugun(), -1);
        for (; n < 400; n++, t = K.gunEkle(t, -1)) { const ds = K.dozlar(t); if (!ds.length || ds.some(d => d.durum !== 'alindi')) break; }
        const b = K.dozlar(K.bugun());
        return n + (b.length && b.every(d => d.durum === 'alindi') ? 1 : 0);
    };

    /* ---------- Doz eylemleri ---------- */
    K.kapanan = new Set(); // yeni kapanan gözler: kapak hareketi bir kez oynar
    K.olay = (tur, baslik, metin) => { K.s.bildirimler.unshift({ id: 'b' + Date.now() + Math.random().toString(36).slice(2, 5), tur, baslik, metin, t: K.simdi().toISOString(), okundu: false }); K.s.bildirimler.length = Math.min(K.s.bildirimler.length, 60); };
    K.dozAl = (anahtarlar, kim = 'ben', ne = null) => {
        const an = ne || K.simdi().toISOString();
        const alinan = [];
        for (const k of [].concat(anahtarlar)) {
            const d = K.dozBul(k);
            if (!d || d.durum === 'alindi') continue; // aynı doz ikinci kez kaydedilmez
            const onceki = { k, kayit: K.s.kayit[k] || null, ertele: K.s.ertele[k] || null, stok: d.ilac.stok };
            onceki.dusen = d.ilac.stokAcik ? Math.min(d.ilac.stok, d.ilac.adet) : 0;
            K.s.kayit[k] = { d: 'alindi', t: an, kim, dusen: onceki.dusen };
            delete K.s.ertele[k];
            d.ilac.stok -= onceki.dusen;
            if (onceki.dusen && ((onceki.stok > d.ilac.esik && K.stokAz(d.ilac)) || d.ilac.stok <= 0)) K.olay('stok', d.ilac.stok <= 0 ? `${d.ilac.ad} bitti` : `${d.ilac.ad} azalıyor`, d.ilac.stok <= 0 ? 'Yeni kutu alınca sayıyı güncelleyin.' : `${P.stokYazi(d.ilac)}.`);
            alinan.push({ ...onceki, d });
            K.olay('alindi', `${d.ilac.ad} alındı`, `Planlanan saat ${d.saat}`);
        }
        if (!alinan.length) return [];
        const goz = K.gozler(alinan[0].d.tarih).find(g => g.id === alinan[0].d.dilim);
        if (goz.durum === 'alindi') K.kapanan.add(goz.id);
        K.titret(30);
        return alinan;
    };
    K.dozGeriAl = kayitlar => {
        for (const o of kayitlar) {
            if (o.kayit) K.s.kayit[o.k] = o.kayit; else if (o.d.tarih < K.bugun() && !o.ertele) K.s.kayit[o.k] = { d: 'kacti', t: null }; else delete K.s.kayit[o.k];
            if (o.ertele) K.s.ertele[o.k] = o.ertele; else delete K.s.ertele[o.k];
            if (o.dusen) o.d.ilac.stok += o.dusen;
            const i = K.s.bildirimler.findIndex(b => b.baslik === `${o.d.ilac.ad} alındı` || b.baslik === `${o.d.ilac.ad} atlandı`);
            if (i > -1) K.s.bildirimler.splice(i, 1);
        }
    };
    /* Alma akışı: erken alım ve çift doz koruması burada, tek yerde */
    K.al = async (anahtarlar, { sessiz = false } = {}) => {
        const ds = [].concat(anahtarlar).map(K.dozBul).filter(d => d && d.durum !== 'alindi');
        if (!ds.length) return false;
        const erken = Math.min(...ds.map(K.hedefDk)) - Math.floor(K.simdiDk());
        const adlar = ds.map(d => d.ilac.ad).join(', ');
        let ne = null;
        if (ds[0].tarih < K.bugun() && !K.s.ertele[ds[0].k]) {
            /* Geçmiş günün dozu: şimdiki saat yazılmaz, kullanıcı ne zaman aldığını söyler */
            const s = await K.saatSor(`${K.tarihYaz(ds[0].tarih, false)} günü saat kaçta aldınız?`, ds[0].saat);
            if (!s) return false;
            const t = K.tarihten(ds[0].tarih); t.setHours(+s.slice(0, 2), +s.slice(3), 0, 0); ne = t.toISOString();
        }
        if (ds[0].tarih === K.bugun() && erken > 45) {
            const sonlar = ds.map(d => [d.ilac.ad, K.sonAlinis(d.ilac.id)]).filter(x => x[1]);
            const son = sonlar.length && (ds.length > 1 ? sonlar.map(x => `${x[0]} ${x[1]}`).join(', ') : sonlar[0][1]);
            const ok = await K.onay({
                baslik: `Bu doza ${K.sureYaz(erken)} var`,
                metin: `${adlar} için planlanan saat ${ds[0].saat}.${son ? ` Son alınış: ${son}.` : ''} Erken almak dozların birbirine yaklaşmasına yol açabilir. Emin değilseniz doktorunuza ya da eczacınıza sorun.`,
                evet: 'Evet, şimdi aldım', hayir: 'Vazgeç', vurguHayir: true,
            });
            if (!ok) return false;
        }
        const kayitlar = K.dozAl(ds.map(d => d.k), 'ben', ne);
        K.yenile();
        if (!sessiz) K.alindiCubugu(kayitlar);
        return kayitlar;
    };
    K.alindiCubugu = kayitlar => {
        const adlar = kayitlar.length > 1 ? `${kayitlar.length} ilaç alındı` : K.kilitli && K.s.ayar.adGizle ? 'İlaç alındı' : `${kayitlar[0].d.ilac.ad} alındı`;
        K.snack(`${adlar}, ${K.saatYaz(new Date(K.s.kayit[kayitlar[0].k].t))}`, { eylem: 'Geri al', sure: 10, fn: () => { K.dozGeriAl(kayitlar); K.yenile(); K.snack('Geri alındı. Doz yeniden bekliyor.'); } });
    };
    K.erteleHakki = k => K.s.ayar.erteleMax - ((K.s.ertele[k] && K.s.ertele[k].n) || 0);
    K.ertele = (anahtarlar, dk) => {
        const an = Math.round(K.simdiDk()), b = K.bugun();
        const ks = [].concat(anahtarlar).filter(k => K.erteleHakki(k) > 0);
        if (!ks.length) { K.yenile(); K.snack('Bu dozun erteleme hakkı bitti. Doz listede bekliyor.'); return false; }
        const adlar = ks.map(k => K.dozBul(k).ilac.ad).join(', ');
        for (const k of ks) K.s.ertele[k] = { dk: an + dk + 1440 * K.gunFark(k.split('|')[1], b), n: ((K.s.ertele[k] && K.s.ertele[k].n) || 0) + 1 };
        K.olay('ertelendi', `${adlar} ertelendi`, `Yeniden çalacağı saat ${K.dkSaat(an + dk)}`);
        K.yenile();
        K.snack(`Alarm ${K.dkSaat(an + dk)} saatinde yeniden çalacak.`);
        return true;
    };
    K.ATLAMA = [
        ['side_effect', 'Yan etki yaptı'], ['out_of_stock', 'İlacım bitti'], ['felt_better', 'Kendimi iyi hissediyorum'],
        ['doctor_advised', 'Doktorum söyledi'], ['forgot', 'Unuttum, vakti geçti'], ['other', 'Başka bir neden'],
    ];
    K.atla = (anahtarlar, neden, not) => {
        const kayitlar = [];
        for (const k of [].concat(anahtarlar)) {
            const d = K.dozBul(k);
            kayitlar.push({ k, kayit: K.s.kayit[k] || null, ertele: K.s.ertele[k] || null, stok: d.ilac.stok, d });
            K.s.kayit[k] = { d: 'atlandi', t: K.simdi().toISOString(), neden, not, kim: 'ben' };
            delete K.s.ertele[k];
            K.olay('atlandi', `${d.ilac.ad} atlandı`, (K.ATLAMA.find(a => a[0] === neden) || [])[1] || '');
        }
        K.yenile();
        K.snack('Atlandı olarak kaydedildi.', { eylem: 'Geri al', sure: 10, fn: () => { K.dozGeriAl(kayitlar); K.yenile(); } });
    };

    /* ---------- Ses, titreşim, okuma ---------- */
    let ac = null;
    const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; };
    K.sesAc = ctx;
    K.MELODILER = [
        ['soft_chime', 'Yumuşak melodi', 'Sakin, yükselen notalar', [523, 659, 784, 1047], 0.34, 'sine'],
        ['crystal_bell', 'Kristal çan', 'Berrak tek vuruşlar', [1319, 1568, 1319], 0.5, 'triangle'],
        ['zen_garden', 'Huzurlu Zen', 'Kalın ve uzun çan', [262, 392], 0.9, 'sine'],
        ['clinical_pulse', 'Klinik nabız', 'Düzenli çift vuruş', [880, 880], 0.22, 'square'],
        ['urgent_alert', 'Kritik ve acil', 'Hızlı, gözden kaçmaz', [988, 740, 988, 740], 0.16, 'square'],
        ['morning_vital', 'Sabah marimbası', 'Neşeli ve kısa', [587, 740, 880, 1175, 880], 0.18, 'triangle'],
    ];
    K.melodiCal = (id = K.s.ayar.melodi, ses = K.s.ayar.ses) => {
        const c = ctx(); if (!c || c.state !== 'running' || K.sessiz) return;
        const m = K.MELODILER.find(x => x[0] === id) || K.MELODILER[0];
        m[3].forEach((f, i) => {
            const t = c.currentTime + i * m[4];
            const o = c.createOscillator(), g = c.createGain();
            o.type = m[5]; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime((ses / 100) * (m[5] === 'square' ? 0.07 : 0.22), t + 0.02);
            g.gain.exponentialRampToValueAtTime(0.0001, t + m[4] * 1.7);
            o.connect(g).connect(c.destination); o.start(t); o.stop(t + m[4] * 1.8);
        });
    };
    K.titret = d => { try { navigator.vibrate && navigator.vibrate(d); } catch (e) { /* desteklenmiyor */ } };
    K.oku = metin => {
        if (!('speechSynthesis' in window)) return false;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(metin);
        u.lang = 'tr-TR'; u.rate = K.s.ayar.tts.hiz; u.pitch = K.s.ayar.tts.ton;
        const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.startsWith('tr'));
        if (v) u.voice = v;
        speechSynthesis.speak(u);
        return true;
    };
    /* Alarmda ve Seslendirme ekranındaki örnekte okunan cümle: tek kaynak */
    K.okumaMetni = ilaclar => {
        const t = K.s.ayar.tts;
        if (K.s.ayar.adGizle) return 'İlaç zamanı.';
        const parca = i => [
            [t.ad && i.ad, t.doz && K.dozYaz(i).replace(/\bmg\b/g, 'miligram').replace(/\bmcg\b/g, 'mikrogram')].filter(Boolean).join(', '),
            t.talimat && i.talimat !== 'any_time' && K.TALIMAT[i.talimat],
        ].filter(Boolean).map(x => `${x}.`).join(' ');
        return ['İlaç zamanı.', ...ilaclar.map(parca)].filter(Boolean).join(' ').replace(/(\d+),5\b/g, '$1 buçuk');
    };
    K.sus = () => { try { speechSynthesis.cancel(); } catch (e) { /* yok */ } };

    /* ---------- Gezinme ---------- */
    K.ekranlar = {};
    const YOK = { ciz: () => `${P.ust('Hazırlanıyor')}` };
    const tanim = ad => K.ekranlar[ad] || YOK;
    K.ekran = (ad, tanim) => { K.ekranlar[ad] = tanim; };
    K.eylemler = {};
    K.eylem = (ad, fn) => { if (typeof ad === 'object') Object.assign(K.eylemler, ad); else K.eylemler[ad] = fn; };
    K.yigin = [{ ad: 'bugun', p: {}, kayma: 0 }];
    K.tepe = () => K.yigin[K.yigin.length - 1];
    const el = s => document.querySelector(s);

    K.git = (ad, p = {}) => { K.sheetKapat(true); const t = K.tepe(); t.kayma = (el('.ekran') || {}).scrollTop || 0; K.yigin.push({ ad, p, kayma: 0 }); K.ciz('sag'); };
    K.degistir = (ad, p = {}) => { K.sheetKapat(true); K.yigin[K.yigin.length - 1] = { ad, p, kayma: 0 }; K.ciz('sag'); };
    K.sekme = (ad, p = {}) => { K.sheetKapat(true); K.yigin = [{ ad, p, kayma: 0 }]; K.ciz(); };
    K.geri = () => {
        if (K._sheet) { K.sheetKapat(); return; }
        if (K.alarmDurum) return; // alarm geri tuşuyla kapanmaz: yanlışlıkla kaçan doz olmasın
        const t = K.tepe(), tn = tanim(t.ad);
        if (tn.geri && tn.geri(t.p) === false) return;
        if (K.yigin.length > 1) { K.yigin.pop(); K.ciz('sol'); } else if (t.ad !== 'bugun' && tn.sekme) K.sekme('bugun');
    };

    let sonEkran = null;
    K.ciz = yon => {
        const kap = el('#icerik'); if (!kap) return;
        const t = K.tepe(), tn = tanim(t.ad);
        const eski = el('.ekran');
        const ayni = sonEkran === t && eski;
        const kayma = ayni ? eski.scrollTop : t.kayma;
        const yatay = ayni ? [...eski.querySelectorAll('.yatay')].map(x => x.scrollLeft) : [];
        const odak = document.activeElement && kap.contains(document.activeElement) ? document.activeElement : null;
        const odakId = odak && odak.id, sec = odak && 'selectionStart' in odak ? [odak.selectionStart, odak.selectionEnd] : null;
        const odakE = odak && !odakId && odak.dataset && odak.dataset.e ? `[data-e="${odak.dataset.e}"]${odak.dataset.x ? `[data-x="${CSS.escape(odak.dataset.x)}"]` : ''}` : null;
        if (!ayni && !K._snack && Date.now() - snackAn > 700) K.snackKapat(); // eski bilgi yeni ekrana taşınmasın; 'Geri al' taşınır
        if (!ayni && sonEkran && K.ekranlar[sonEkran.ad] && K.ekranlar[sonEkran.ad].kapandi) K.ekranlar[sonEkran.ad].kapandi(sonEkran.p);
        const sekmeli = !!tn.sekme;
        kap.innerHTML = `<main class="ekran ${sekmeli ? 'sekmeli' : ''} ${tn.altli ? 'altli' : ''} ${yon === 'sag' ? 'giris-sag' : yon === 'sol' ? 'giris-sol' : ''}" data-ekran="${t.ad}" tabindex="-1">${tn.ciz(t.p)}</main>${tn.alt ? `<div class="alt-bar">${tn.alt(t.p)}</div>` : ''}${sekmeli ? K.altCubuk(tn.sekme) : ''}`;
        const yeni = el('.ekran');
        yeni.scrollTop = kayma;
        yeni.querySelectorAll('.yatay').forEach((x, i) => { x.scrollLeft = yatay[i] || 0; });
        if (odakId || odakE) { const h = odakId ? document.getElementById(odakId) : yeni.querySelector(odakE); if (h) { h.focus({ preventScroll: true }); if (sec && h.setSelectionRange && sec[0] != null) try { h.setSelectionRange(sec[0], sec[1]); } catch (e) { /* tür desteklemiyor */ } } }
        else if (!ayni && yon) yeni.focus({ preventScroll: true });
        sonEkran = t;
        if (tn.acildi) tn.acildi(yeni, t.p, !ayni);
        K.kapanan.clear();
        if (acanSec && (!document.activeElement || document.activeElement === document.body)) { const h = yeni.querySelector(acanSec); if (h) h.focus({ preventScroll: true }); }
        acanSec = null;
        if (odakE && (!document.activeElement || document.activeElement === document.body)) yeni.focus({ preventScroll: true }); // basılan düğme kalktıysa odak sayfada kalsın
        K.cerceve();
    };
    /* Üstte pencere, alarm ya da kilit varken arkadaki ekran okuyucuya da kapalıdır */
    let acanSec = null;
    K.perdele = () => {
        const sos = el('#ai-sos'), sosAcik = !!(sos && sos.childElementCount), ayarla = (s, v) => { const x = el(s); if (x) x.inert = v; };
        ayarla('#icerik', !!K._sheet || !!K.alarmDurum || !!K.kilitli || sosAcik);
        ayarla('#kilit', !!K.alarmDurum || !!K._sheet); ayarla('#alarm', !!K._sheet); ayarla('#ai-sos', !!K._sheet || !!K.alarmDurum);
    };

    /* ---------- Sheet, onay, snack, üst bildirim ---------- */
    K._sheet = null;
    /* icerik ve alt: metin ya da () => metin. K.sheetCiz() ile yeniden çizilir. */
    K.sheet = o => {
        /* Açık şerit pencerenin düğmesini örtmesin. Aynı anda gelen bilgi penceresiyse 'Geri al' kapanışta yeniden çıkar */
        const geriDon = K._snack && Date.now() - snackAn < 400 ? snackSon : null;
        K.snackKapat(); o.geriDon = geriDon;
        const onceki = K._sheet; if (onceki && onceki.kapandi) onceki.kapandi();
        K._sheet = o; o.acan = o.acan || document.activeElement;
        K.sheetCiz(true);
    };
    K.sheetCiz = ilk => {
        const o = K._sheet, kat = el('#katman'); if (!o) { kat.innerHTML = ''; return; }
        const f = x => (typeof x === 'function' ? x() : x || '');
        const eskiKay = !ilk && el('.sheet-ic') ? el('.sheet-ic').scrollTop : 0;
        const aId = !ilk && document.activeElement ? document.activeElement.id : '';
        const aSec = aId && 'selectionStart' in document.activeElement ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
        const aE = !ilk && document.activeElement && document.activeElement.dataset ? document.activeElement.dataset : {};
        kat.innerHTML = `<div class="perde" ${o.kilitli ? '' : 'data-e="sheet-kapat"'} ${ilk ? '' : 'style="animation:none"'}></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${K.kac(f(o.baslik))}" tabindex="-1" ${ilk ? '' : 'style="animation:none"'}><header class="sheet-bas"><h2>${K.kac(f(o.baslik))}</h2>${o.kilitli ? '' : `<button class="ikon-dugme" data-e="sheet-kapat" aria-label="Kapat">${P.ikon('kapat')}</button>`}</header><div class="sheet-ic">${f(o.icerik)}</div>${o.alt ? `<footer class="sheet-alt ${o.dikey ? 'dikey' : ''}">${f(o.alt)}</footer>` : ''}</section>`;
        el('.sheet-ic').scrollTop = eskiKay; K.perdele();
        const h = aId ? document.getElementById(aId) : aE.e ? kat.querySelector(`[data-e="${aE.e}"]${aE.x ? `[data-x="${CSS.escape(aE.x)}"]` : ''}`) : null;
        (h || el('.sheet')).focus({ preventScroll: true });
        if (h && aSec && aSec[0] != null) try { h.setSelectionRange(aSec[0], aSec[1]); } catch (e) { /* tür desteklemiyor */ }
        if (o.acildi) o.acildi(el('.sheet'), ilk);
    };
    K.sheetKapat = () => {
        const o = K._sheet; if (!o) return;
        K._sheet = null; el('#katman').innerHTML = ''; K.perdele();
        const a = o.acan;
        if (a && a.dataset && a.dataset.e) acanSec = `[data-e="${a.dataset.e}"]${a.dataset.x ? `[data-x="${CSS.escape(a.dataset.x)}"]` : ''}`; // ekran yeniden çizilirse aynı düğme bulunur
        if (o.kapandi) o.kapandi();
        if (!K._sheet && a && a.isConnected) a.focus({ preventScroll: true });
        if (!K._sheet && o.geriDon && !K.kilitli) K.snack(o.geriDon.metin, o.geriDon);
    };
    K.onay = ({ baslik, metin, evet = 'Evet', hayir = 'Vazgeç', yikici = false, vurguHayir = false }) => new Promise(coz => {
        let sonuc = false;
        K._onay = v => { sonuc = v; K.sheetKapat(); };
        K.sheet({
            baslik, icerik: `<p>${K.kac(metin).replace(/\n/g, '<br>')}</p>`, dikey: true,
            alt: `<button class="dugme ${yikici ? 'tehlike' : vurguHayir ? 'ikincil' : 'ana'}" data-e="onay" data-x="1" ${vurguHayir ? 'style="order:2"' : ''}>${K.kac(evet)}</button><button class="dugme ${vurguHayir ? 'ana' : 'ikincil'}" data-e="onay" data-x="0">${K.kac(hayir)}</button>`,
            kapandi: () => coz(sonuc),
        });
    });
    K.bilgi = (baslik, metin, dugme = 'Tamam') => K.sheet({ baslik, icerik: `<p>${K.kac(metin).replace(/\n/g, '<br>')}</p>`, alt: `<button class="dugme ana" data-e="sheet-kapat">${K.kac(dugme)}</button>` });

    let snackZ = null, snackAn = 0, snackSon = null;
    K.snack = (metin, { eylem, fn, sure = 4 } = {}) => {
        if (K.kilitli) eylem = fn = undefined; // kilitli telefonda kayıt geri alınamaz
        clearTimeout(snackZ); K._snack = fn || null; snackAn = Date.now(); snackSon = fn ? { metin, eylem, fn, sure } : null;
        const s = el('#snack');
        s.innerHTML = `<div class="snack ${K._sheet ? 'ustte' : K.kilitli ? 'kilitte' : ''} ${tanim(K.tepe().ad).sekme || tanim(K.tepe().ad).alt ? '' : 'asagida'}" style="--sure:${sure}s"><span>${K.kac(metin)}</span>${eylem ? `<button data-e="snack">${K.kac(eylem)}</button>` : ''}</div>`;
        snackZ = setTimeout(() => { s.innerHTML = ''; }, sure * 1000);
    };
    K.snackKapat = () => { clearTimeout(snackZ); K._snack = null; el('#snack').innerHTML = ''; };

    let ustZ = null;
    /* o: {baslik, metin, dugmeler:[[ad, eylem, x]], sure} */
    K.ustBildirim = o => {
        clearTimeout(ustZ);
        el('#ustbildirim').innerHTML = `<div class="ust-bildirim bildirim-kart" role="alert">${K.bildirimIci(o)}</div>`;
        ustZ = setTimeout(K.ustKapat, (o.sure || 12) * 1000);
    };
    K.ustKapat = () => { clearTimeout(ustZ); el('#ustbildirim').innerHTML = ''; };
    K.bildirimIci = o => `<div class="ustu">${P.ikon('hap', 18)} İlaç Hatırlatıcı<span style="margin-left:auto">şimdi</span></div><div class="bi">${K.kac(o.baslik)}</div><div class="bm">${K.kac(o.metin)}</div>${o.dugmeler ? `<div class="be">${o.dugmeler.map(d => `<button data-e="${d[1]}" data-x="${K.kac(d[2] || '')}">${K.kac(d[0])}</button>`).join('')}</div>` : ''}`;

    /* ---------- Alarm ---------- */
    K.alarmDurum = null; // {anahtarlar, basla, test, bitti}
    let alarmSes = null;
    K.geceMi = () => { const a = K.s.ayar; if (!a.gece) return false; const n = K.simdiDk(), b = K.saatDk(a.geceBas), s = K.saatDk(a.geceBit); return b > s ? n >= b || n < s : n >= b && n < s; };
    K.alarmCal = (anahtarlar, { test = false } = {}) => {
        const ds = test ? [] : anahtarlar.map(K.dozBul).filter(d => d && K.acikMi(d));
        if (!test && !ds.length) return;
        const bildirimMetni = K.s.ayar.adGizle ? ['İlaç zamanı', 'İlacın adını görmek için uygulamayı açın.'] : [`${ds.map(d => d.ilac.ad).join(', ') || 'Test alarmı'}`, ds.length ? `${ds[0].saat} dozu. ${ds.map(K_dozMetni).join(', ')}` : 'Alarmınız çalışıyor.'];
        if (!K.s.izin.bildirim) { K.kacirilanAlarm = true; return; }
        /* Hayati ilaçta melodi ve en az %80 ses her iki yolda da aynıdır */
        const kritik = ds.some(d => d.ilac.kritik);
        const ses = () => { K.melodiCal(kritik ? 'urgent_alert' : undefined, kritik ? Math.max(80, K.s.ayar.ses) : undefined); K.titret([220, 120, 220]); };
        const okut = (bekle, kosul) => { if (K.s.ayar.tts.acik && ds.length) setTimeout(() => kosul() && !K.sessiz && K.oku(Array(K.s.ayar.tts.tekrar || 1).fill(K.okumaMetni(ds.map(d => d.ilac))).join(' ')), bekle); };
        if (!K.s.ayar.tamEkran || !K.s.izin.tamEkran || (K.geceMi() && !test)) {
            const ks = ds.map(d => d.k), hak = ks.some(k => K.erteleHakki(k) > 0);
            K.ustBildirim({ baslik: bildirimMetni[0], metin: bildirimMetni[1], sure: test ? 8 : 25, dugmeler: test ? [['Kapat', 'ust-kapat', '']] : [['Aldım', 'ust-al', ks.join(',')], ...(hak ? [['Ertele', 'ust-ertele', ks.join(',')]] : [])] });
            K.bildirimBek = test ? null : { ks, basla: Date.now() }; // yanıtsız kalırsa tik() yeniden çaldırır
            ses(); okut(1500, () => true); return;
        }
        K.sheetKapat(true); K.ustKapat(); K.snackKapat();
        K.alarmDurum = { anahtarlar: ds.map(d => d.k), basla: Date.now(), test }; K.bildirimBek = null;
        K.s.calan = test ? null : K.alarmDurum.anahtarlar; K.kaydet(); // sayfa kapanıp açılırsa alarm yeniden çalar
        ses(); clearInterval(alarmSes); alarmSes = setInterval(ses, 2600);
        okut(1500, () => K.alarmDurum && !K.alarmDurum.sustu);
        K.alarmCiz();
    };
    const K_dozMetni = d => K.dozYaz(d.ilac);
    K.alarmSustur = () => { clearInterval(alarmSes); K.sus(); };
    K.alarmBitir = () => { K.alarmSustur(); K.alarmDurum = null; K.s.calan = null; K.alarmCiz(); K.yenile(); };
    K.alarmCiz = () => { el('#alarm').innerHTML = K.alarmDurum ? K.ekranAlarm(K.alarmDurum) : ''; const a = el('.alarm'); if (a) a.focus({ preventScroll: true }); K.cerceve(); };

    /* Zamanı ileri al. Aradaki alarmlar çalmaz, kaçan doz kaçtı sayılır. */
    K.ileri = dk => { const oncekiGun = K.bugun(); K.s.kayma += dk * DK; K.gunKapat(oncekiGun); sonGun = K.bugun(); K.sonCalma = K.simdiDk(); K.yenile(); };
    /* Gün döndüyse sonuçlanmamış dozları kaçtı olarak kapat */
    K.gunKapat = onceki => {
        const b = K.bugun();
        for (let t = onceki; t < b; t = K.gunEkle(t, 1)) {
            /* Gece geç dozlar ve gece yarısını aşan ertelemeler, süreleri dolana kadar (60 dk) beklemeyi sürdürür */
            for (const i of K.s.ilaclar) if (i.aktif) for (const s of i.saatler) { const k = `${i.id}|${t}|${s}`; if (K.planli(i, t, s) && !K.s.kayit[k] && !K.s.ertele[k]) K.s.ertele[k] = { dk: K.saatDk(s), n: 0 }; }
        }
        K.dundenKapat();
    };
    K.dundenKapat = () => {
        let n = 0;
        for (const k of Object.keys(K.s.ertele)) {
            const [id, t, saat] = k.split('|'); if (t >= K.bugun()) continue;
            if (K.s.kayit[k] || !K.ilac(id)) { delete K.s.ertele[k]; continue; }
            if (K.durumu(k, t, saat) === 'kacti') { K.s.kayit[k] = { d: 'kacti', t: null }; delete K.s.ertele[k]; n++; }
        }
        return n;
    };
    K.sonrakiAlarma = () => {
        const s = K.siradaki(), eskiGun = K.bugun();
        K.sesAc();
        if (s && s.dk - K.simdiDk() > 0.05) { K.s.kayma += (s.dk - K.simdiDk()) * DK - 1500; if (K.bugun() !== eskiGun) K.gunKapat(eskiGun); }
        else if (!s) {
            const y = K.yarinIlk(); if (!y) { K.snack('Planlı doz yok. Önce bir ilaç ekleyin.'); return; }
            const g = K.bugun(); K.s.kayma += (1440 - K.simdiDk() + K.saatDk(y.saat)) * DK - 1500; K.gunKapat(g);
        } else { K.alarmCal(s.dozlar.map(d => d.k)); return; }
        sonGun = K.bugun(); K.sonCalma = K.simdiDk(); K.yenile();
    };

    let sonDk = null, sonGun = null;
    K.tik = () => {
        const n = K.simdiDk(), g = K.bugun();
        if (sonGun && g !== sonGun) { K.gunKapat(sonGun); K.sonCalma = -1; K.yenile(); }
        sonGun = g;
        if (K.sonCalma == null || K.sonCalma > n) K.sonCalma = n;
        if (!K.alarmDurum && K.s.kurulum) {
            const vakti = [...K.dundenKalan(), ...K.dozlar(g)].filter(d => !d.kayit && K.hedefDk(d) > K.sonCalma && K.hedefDk(d) <= n);
            K.sonCalma = n;
            if (vakti.length) K.alarmCal(vakti.map(d => d.k));
        }
        /* Yanıtsız bildirim de alarm gibi yinelenir */
        if (K.bildirimBek && !K.alarmDurum && Date.now() - K.bildirimBek.basla > 3 * DK) { const ks = K.bildirimBek.ks.filter(k => { const d = K.dozBul(k); return d && K.acikMi(d) && !(K.s.ertele[k] && K.hedefDk(d) > n); }); K.bildirimBek = null; if (ks.length) K.ertele(ks, K.s.ayar.erteleDk); }
        /* 3 dakika yanıtsız kalan alarm: hak varsa kendiliğinden ertelenir */
        if (K.alarmDurum && !K.alarmDurum.test && !K.alarmDurum.bitti && Date.now() - K.alarmDurum.basla > 3 * DK) {
            const ks = K.alarmDurum.anahtarlar; const hak = K.erteleHakki(ks[0]) > 0; K.alarmBitir();
            if (hak) K.ertele(ks, K.s.ayar.erteleDk);
        }
        document.querySelectorAll('[data-saat]').forEach(x => { x.textContent = K.saatYaz(K.simdi()); });
        const dk = Math.floor(n);
        if (dk !== sonDk) {
            const ilk = sonDk === null; sonDk = dk; if (K.dundenKapat()) K.kaydet();
            if (!ilk && !K._sheet && !K.alarmDurum && tanim(K.tepe().ad).canli && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) K.ciz();
            K.kaydet();
        }
        if (K.kumandaTik) K.kumandaTik();
    };

    /* ---------- Olay dağıtımı ---------- */
    document.addEventListener('click', ev => {
        ctx();
        const h = ev.target.closest('[data-e]');
        if (!h || h.disabled) return;
        const fn = K.eylemler[h.dataset.e];
        if (fn) { ev.preventDefault(); fn(h.dataset.x, h, ev); } else console.warn('Tanımsız eylem:', h.dataset.e);
    });
    document.addEventListener('input', ev => { const h = ev.target.closest('[data-g]'); if (h && K.eylemler[h.dataset.g]) K.eylemler[h.dataset.g](h.value, h, ev); });
    document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') { K.geri(); return; }
        if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('input[data-enter]')) { const f = K.eylemler[ev.target.dataset.enter]; if (f) { ev.preventDefault(); f(ev.target.dataset.x, ev.target, ev); } }
        /* Tab, açık pencerenin dışına çıkmasın */
        if (ev.key === 'Tab') {
            const kap = el('.alarm') || el('.sheet') || el('.kilit'); if (!kap) return;
            const o = [...kap.querySelectorAll('button:not(:disabled),input,textarea,[tabindex="0"]')]; if (!o.length) return;
            const i = o.indexOf(document.activeElement);
            if (ev.shiftKey && i <= 0) { ev.preventDefault(); o[o.length - 1].focus(); } else if (!ev.shiftKey && i === o.length - 1) { ev.preventDefault(); o[0].focus(); } else if (i === -1) { ev.preventDefault(); o[0].focus(); }
        }
    });
    K.eylem({
        geri: () => K.geri(),
        git: (x, h) => K.git(x, h.dataset.p ? JSON.parse(h.dataset.p) : {}),
        sekme: x => K.sekme(x),
        'sheet-kapat': () => K.sheetKapat(),
        onay: x => K._onay(x === '1'),
        snack: () => { const f = K._snack; K.snackKapat(); if (f) f(); },
        'ust-kapat': () => K.ustKapat(),
        'ust-al': x => { K.bildirimBek = null; K.ustKapat(); K.al(x.split(',')); },
        'ust-ertele': x => { K.bildirimBek = null; K.ustKapat(); K.ertele(x.split(','), K.s.ayar.erteleDk); },
        ayar: (x, h) => { K.s.ayar[x] = !K.s.ayar[x]; K.yenile(); if (K._sheet) K.sheetCiz(); },
    });
})();
