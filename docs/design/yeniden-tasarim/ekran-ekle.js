/* İlaç ekleme: adım adım ekle/düzenle, barkod, kutuyu fotoğrafla, e-reçete, cümleyle ekleme */
(function () {
    const K = window.K, P = window.P, kac = K.kac;

    document.head.insertAdjacentHTML('beforeend', `<style>
.ek-ust{position:sticky;top:0;z-index:6;background:var(--zemin);padding:48px 20px 8px}
.ek-bas{display:flex;align-items:center;gap:12px}
.ek-bas .orta{flex:1;min-width:0;display:flex;align-items:baseline;justify-content:space-between;gap:4px 10px;flex-wrap:wrap}
.ek-bas h1{font-size:var(--y19);font-weight:700;line-height:1.2}
.ek-bas p{font-size:var(--y15);color:var(--murekkep2);overflow-wrap:anywhere}
.ek-ilerle{display:flex;gap:5px;margin:8px 0 10px}
.ek-ilerle i{flex:1;height:6px;border-radius:3px;background:var(--yuzey2)}
.ek-ilerle i.d{background:var(--vurgu)}
.ek-onizle{border-radius:22px;padding:10px;display:grid;gap:8px}
.ek-onsatir{display:flex;align-items:center;gap:12px;min-width:0}
.ek-onhap{width:64px;height:64px;border-radius:16px;background:var(--kutu-goz);display:grid;place-items:center;flex:none;box-shadow:inset 0 3px 7px rgba(0,0,0,.4)}
.ek-onad{font-size:var(--y19);font-weight:700;line-height:1.15;overflow-wrap:anywhere}
.ek-ondetay{font-size:var(--y15);color:var(--kutu-yazi2);line-height:1.25;overflow-wrap:anywhere}
.ek-mini .kutu{padding:5px;gap:5px;border-radius:16px}
.ek-mini .kg{padding-bottom:3px}
.ek-mini .kg .yuva{height:40px;border-radius:11px}
.ek-mini .kg .haplar{padding:3px;gap:0}
.ek-mini .kg .haplar svg{width:26px;height:26px}
.ek-mini .kg .kad{margin-top:3px}
.ek-mini .kg .kalt{display:none}
.ek-icerik{padding:6px 20px 0}
.ek-soru{font-size:var(--y22);line-height:1.2;font-weight:700;margin:6px 0 4px;text-wrap:balance}
.ek-ipucu{color:var(--murekkep2);font-size:var(--y15);margin:2px 0 14px}
.ek-formlar{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(72px*var(--o)),1fr));gap:8px;margin:0 16px}
.ek-form{position:relative;display:grid;justify-items:center;align-content:start;gap:2px;padding:10px 4px 8px;border-radius:16px;background:var(--yuzey2);box-shadow:inset 0 0 0 1.5px var(--cizgi);min-height:88px;font-size:var(--y14);font-weight:600;text-align:center;line-height:1.15}
.ek-form.secili{background:var(--vurgu-zemin);box-shadow:inset 0 0 0 2px var(--vurgu)}
.ek-form .goz-isaret{position:absolute;top:5px;right:5px}
.ek-renkler{display:grid;grid-template-columns:repeat(5,1fr);gap:12px 8px;margin:0 16px;justify-items:center}
.ek-renk{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 0 0 1.5px var(--halka)}
.ek-renk.secili{box-shadow:inset 0 0 0 1.5px var(--halka),0 0 0 3px var(--zemin),0 0 0 6px var(--vurgu)}
.ek-adet{display:flex;align-items:center;justify-content:space-between;padding:10px 12px}
.ek-adet .deger{text-align:center}
.ek-adet b{font-size:var(--y30);display:block;line-height:1.1;font-variant-numeric:tabular-nums}
.ek-adet span{font-size:var(--y15);color:var(--murekkep2)}
.ek-adet .ikon-dugme{width:56px;height:56px}
.ek-adet .ikon-dugme:disabled{opacity:.4}
.ek-kutublok{margin:0 16px;padding:12px;border-radius:24px}
.ek-kutublok p{color:var(--kutu-yazi2);font-size:var(--y15);padding:10px 4px 2px}
.ek-sat{display:flex;align-items:center;position:relative}
.ek-sat+.ek-sat::before,.ek-sat+.satir::before,.satir+.ek-sat::before{content:'';position:absolute;left:16px;right:16px;top:0;height:1px;background:var(--cizgi)}
.ek-sat .gov{flex:1;min-width:0;min-height:66px;display:flex;align-items:center;gap:14px;padding:11px 8px 11px 16px;text-align:left}
.ek-sat .gov:active,.ek-sat .sec:active{background:var(--yuzey2)}
.ek-sat .sec{flex:none;width:60px;min-height:66px;display:grid;place-items:center}
.ek-sat .sec+.gov{padding-left:0}
.ek-sat .orta{flex:1;min-width:0}
.ek-sat .ad{display:block;font-size:var(--y17);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.ek-sat .alt-yazi{display:block;font-size:var(--y15);color:var(--murekkep2);line-height:1.35}
.ek-sat .gov>svg{color:var(--murekkep2)}
.ek-sat .ikon-dugme{margin-right:8px}
.ek-eksik{color:var(--uyari)!important;font-weight:700}
.ek-kv{display:flex;justify-content:space-between;gap:14px;padding:12px 16px;min-height:52px;align-items:baseline;position:relative}
.ek-kv+.ek-kv::before{content:'';position:absolute;left:16px;right:16px;top:0;height:1px;background:var(--cizgi)}
.ek-kv span{color:var(--murekkep2);font-size:var(--y15);flex:none}
.ek-kv b{font-weight:600;font-size:var(--y17);text-align:right;overflow-wrap:anywhere}
.ek-kv b.yok{color:var(--murekkep2);font-weight:400}
.ek-not{padding:8px 20px 0;margin:0}
.ek-ad1 .alan{position:relative;margin-top:10px}
.ek-ad1 .alan>span{position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none;white-space:nowrap}
.ek-ornek{display:block;width:100%;text-align:left;min-height:52px;padding:10px 14px;border-radius:12px;box-shadow:inset 0 0 0 1.5px var(--cizgi);background:var(--yuzey);font-size:var(--y15);margin-bottom:8px}
.ek-bitti{display:grid;justify-items:center;gap:10px;text-align:center;padding:30px 28px 0}
.ek-bitti h2{font-size:var(--y22);line-height:1.2}
.ek-bitti p{color:var(--murekkep2)}
.ek-bitti .ek-onhap{width:104px;height:104px;border-radius:30px}
.alt-bar:empty{display:none}
.ek-kamera{position:absolute;inset:0;display:flex;flex-direction:column;background:var(--kutu-goz);color:#fff}
.ek-kamera .bugun-kutu{flex:none;padding:48px 20px 16px}
.ek-kamera .bugun-kutu .baslik{padding:0 0 14px}
.ek-sahne{position:relative;flex:1;min-height:0;overflow:hidden;transition:filter .2s}
.ek-sahne.flas{filter:brightness(1.35)}
.ek-sahne svg.zemin{position:absolute;inset:0;width:100%;height:100%}
.ek-cerceve{position:absolute;left:3%;right:3%;top:23%;aspect-ratio:1.5;display:block}
.ek-cerceve i{position:absolute;width:38px;height:38px;border:4px solid #fff;border-radius:10px}
.ek-cerceve i:nth-child(1){left:0;top:0;border-right:0;border-bottom:0}
.ek-cerceve i:nth-child(2){right:0;top:0;border-left:0;border-bottom:0}
.ek-cerceve i:nth-child(3){left:0;bottom:0;border-right:0;border-top:0}
.ek-cerceve i:nth-child(4){right:0;bottom:0;border-left:0;border-top:0}
.ek-cerceve.dolu i{border-color:var(--aldim)}
.ek-cizgi{position:absolute;left:8px;right:8px;height:3px;border-radius:2px;background:var(--aldim);animation:ekTara 1.8s ease-in-out infinite alternate}
@keyframes ekTara{from{top:6%}to{top:92%}}
.ek-cerceve.genis{left:3%;right:3%;top:22%;aspect-ratio:1.38}
.ek-yazi{position:absolute;left:20px;right:20px;bottom:18px;text-align:center}
.ek-yazi b{display:block;font-size:var(--y19);line-height:1.25}
.ek-yazi span{display:block;font-size:var(--y15);color:var(--kutu-yazi2);margin-top:4px}
.ek-alt{flex:none;padding:14px 16px 36px;display:grid;gap:12px}
.ek-hak{display:flex;align-items:center;justify-content:center;gap:8px;font-size:var(--y15);color:var(--kutu-yazi2)}
.ek-hd{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 2px #fff}
.ek-hd.d{background:#fff}
.ek-pane{flex:1;display:grid;align-content:center;justify-items:center;gap:12px;text-align:center;padding:18px 24px 24px;overflow-y:auto}
.ek-pane h2{font-size:var(--y22);line-height:1.2}
.ek-pane p{color:var(--kutu-yazi2);font-size:var(--y17)}
.ek-pane .daire{width:84px;height:84px;border-radius:50%;background:var(--kutu-kapak);display:grid;place-items:center}
.ek-pane .aldim,.ek-pane .kutu-dugme{width:100%}
.ek-adimlar{display:grid;gap:10px;justify-items:start;margin:0 auto}
.ek-adimlar div{display:flex;align-items:center;gap:10px;font-size:var(--y17);font-weight:600}
.ek-deklansor{width:78px;height:78px;border-radius:50%;border:4px solid #fff;display:grid;place-items:center;flex:none}
.ek-deklansor::after{content:'';width:58px;height:58px;border-radius:50%;background:#fff}
.ek-deklansor:active::after{transform:scale(.9)}
.ek-satir3{display:flex;align-items:center;justify-content:space-between;gap:10px}
.ek-satir3 .ikon-dugme{width:56px;height:56px;background:var(--kutu-kapak);color:#fff}
.ek-oku .kutu{margin:0 auto;max-width:330px}
.ek-oku .kg .kad,.ek-oku .kg .kalt{display:none}
.ek-oku .kg .yuva{height:80px}
.ek-flas-an{position:absolute;inset:0;background:#fff;animation:ekFlas .35s ease-out forwards;pointer-events:none}
@keyframes ekFlas{from{opacity:.9}to{opacity:0}}
.ek-hata-etiket{font-size:var(--y15);color:var(--uyari);font-weight:700}
</style>`);

    /* ---------- Yardımcılar ---------- */
    const kucuk = s => String(s == null ? '' : s).toLocaleLowerCase('tr');
    const kat = K.kat; /* ad eşleştirmede İ/ı ve Türkçe harf katlaması: ASPIRIN = Aspirin */
    const buyukIlk = s => { s = String(s || '').trim(); return s ? s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) : s; };
    const baslikYaz = s => String(s).trim().split(/\s+/).map(w => w.charAt(0).toLocaleUpperCase('tr') + w.slice(1).replace(/I/g, 'i').toLocaleLowerCase('tr')).join(' ');
    const slug = s => kucuk(s).replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ilac';
    const yeniId = ad => { let t = slug(ad), n = 1, id = t; while (K.ilac(id)) id = `${t}-${++n}`; return id; };
    const FAD = { tablet: 'Tablet', oval: 'Oval tablet', kapsul: 'Kapsül', surup: 'Şurup', damla: 'Damla', igne: 'İğne', krem: 'Krem', sprey: 'Sprey', inhaler: 'İnhaler', sase: 'Saşe', flaster: 'Flaster', fitil: 'Fitil', diger: 'Diğer' };
    /* Saat önerisi kullanıcının kendi gün düzeninden gelir: Karşılamada kurulan vakitler, yoksa uyanma ve uyku saatinden hesaplanan vakitler */
    const onerilen = x => { const v = (K.s.ayar.vakitler || {})[x]; return v && K.dilim(v) === x ? v : K.vakitHesapla(K.s.ayar.uyanma, K.s.ayar.uyku)[x]; };
    /* Günde n kez için önerilen saatler (1 ile 6): sabah, öğle, akşam, gece vakitleri; 5 ve 6 uyanma ile uyku arasına eşit yayılır */
    const dagit = n => {
        const o = x => onerilen(x);
        if (n === 1) return [o('sabah')];
        if (n === 2) return [o('sabah'), o('aksam')];
        if (n === 3) return [o('sabah'), o('ogle'), o('aksam')];
        if (n === 4) return [o('sabah'), o('ogle'), o('aksam'), o('gece')];
        const w = K.saatDk(K.s.ayar.uyanma || '08:00'), u = K.saatDk(K.s.ayar.uyku || '23:00'), son = (u <= w ? u + 1440 : u) - 60;
        return [...new Set(Array.from({ length: n }, (_, i) => K.dkSaat((Math.round((w + i * (son - w) / (n - 1)) / 30) * 30) % 1440)))].sort();
    };
    const TALIMAT_SIRA = ['before_meal', 'after_meal', 'with_meal', 'empty_stomach', 'before_sleep', 'any_time'];
    const GUN_SIRA = [1, 2, 3, 4, 5, 6, 0];
    const SURELER = [['suresiz', 'Süresiz', 0], ['5', '5 gün', 5], ['7', '7 gün', 7], ['10', '10 gün', 10], ['14', '14 gün', 14], ['30', '1 ay', 30]];
    const KURLAR = [['21-7', '21 gün al, 7 gün ara'], ['5-2', '5 gün al, 2 gün ara'], ['28-0', '28 gün kesintisiz']];
    const ARALIKLAR = [2, 3, 4, 5, 7];
    const SKT_GUN = [[7, '1 hafta önce'], [14, '2 hafta önce'], [30, '1 ay önce'], [90, '3 ay önce']];
    const rgb = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0xffffff; return [n >> 16, (n >> 8) & 255, n & 255]; };
    const enYakinRenk = r => { const a = rgb(r); let en = K.HAPRENK[0], fark = 1e9; for (const x of K.HAPRENK) { const b = rgb(x[0]), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < fark) { fark = d; en = x; } } return en; };
    const renkAdi = r => enYakinRenk(r)[2];
    const gozAd = s => (K.DILIMLER.find(d => d.id === K.dilim(s)) || {}).ad;
    const siraliSaat = a => [...new Set(a)].sort();
    const saatYazi = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} ve ${a[a.length - 1]}` : a.join('');
    const gunMetni = t => t === K.bugun() ? 'bugün' : t === K.gunEkle(K.bugun(), 1) ? 'yarın' : K.tarihYaz(t);
    const ustuneKaydir = () => { const e = document.querySelector('.ekran'); if (e) e.scrollTop = 0; };
    const disAc = ad => (K.eylemler['demo-dis'] ? K.eylemler['demo-dis'](ad) : K.bilgi(`${ad} açılır`, `Gerçek uygulamada burada ${ad} açılır.`));
    const hak = () => (K.s.barkodHak == null ? 5 : K.s.barkodHak);
    const bilgiSerit = (m, o = {}) => P.serit('bilgi', m, { ...o, tur: 'bilgi' });
    const hapOnizle = f => P.hap({ form: f.form, renk: f.renk, renk2: f.renk2 }, 48);

    /* ---------- Form durumu ---------- */
    const bos = () => ({
        ad: '', etken: '', guc: '', oneriGuc: '', katalogAd: '', form: 'tablet', renk: '#ffffff', renk2: '#c7d0d6', renkAd: 'Beyaz', adet: 1, saatler: [], talimat: null,
        gun: { tur: 'hergun', gunler: [], aralik: 2, kur: '21-7' }, sure: 'suresiz', ozelGun: null, bitisOzel: null, ilkSure: 'suresiz', stok: '', kutuAdet: '', esik: 5, skt: '', sktGun: 30, kritik: false, barkod: '', hakDus: false,
        saatOneri: false, cumle: null, etkenEski: '', adim: 1, ozetten: false, duzenle: null, ilk: '',
    });
    const anlik = f => JSON.stringify({ ad: f.ad.trim(), etken: f.etken, guc: f.guc.trim(), form: f.form, renk: f.renk, adet: f.adet, saatler: f.saatler, talimat: f.talimat, gun: f.gun, sure: f.sure, ozelGun: f.ozelGun, stok: f.stok, esik: f.esik, skt: f.skt, sktGun: f.sktGun, kritik: f.kritik });
    const degisti = f => anlik(f) !== f.ilk;

    /* Adet: tablet biçimlerinde 0,5 adımlı (yarım tablet), öteki biçimlerde tam sayı. null = seçilmedi. */
    const YARIM_FORM = ['tablet', 'oval'];
    const adetAdim = form => (YARIM_FORM.includes(form) ? 0.5 : 1);
    const adetUst = form => (form === 'damla' ? 30 : 10);
    const adetGecerli = (a, form) => a != null && a >= adetAdim(form) && a <= adetUst(form) && Math.abs(a / adetAdim(form) - Math.round(a / adetAdim(form))) < 1e-9;
    const adetYazi = (a, form) => (a == null ? 'Seçilmedi' : `${K.adetYaz(a)} ${K.BIRIM[form] || 'doz'}`);
    /* Biçim değişince geçersiz kalan adet sessizce yuvarlanmaz: seçilmedi olur */
    const adetUyar = f => { if (f.adet != null && !adetGecerli(f.adet, f.form)) f.adet = null; };

    function doldur(f, v) {
        if (v.ad) { f.ad = v.ad; f.katalogAd = v.ad; }
        if (v.etken) f.etken = v.etken;
        if (v.guc) f.guc = v.guc;
        if (v.oneriGuc) f.oneriGuc = v.oneriGuc;
        if (v.form) f.form = v.form;
        if (v.renk) { const y = enYakinRenk(v.renk); f.renk = y[0]; f.renk2 = v.renk2 || y[1]; f.renkAd = y[2]; }
        if (v.adet !== undefined) f.adet = v.adet;
        adetUyar(f);
        if (v.saatler && v.saatler.length) { f.saatler = siraliSaat(v.saatler); f.saatOneri = !!v.saatOneri; }
        if (v.talimat) f.talimat = v.talimat;
        if (v.gun) f.gun = { ...f.gun, ...v.gun, gunler: (v.gun.gunler || []).slice() };
        if (v.sure) { const s = SURELER.find(x => x[2] === v.sure); if (s) { f.sure = s[0]; f.ozelGun = null; } else { f.sure = 'ozel'; f.ozelGun = v.sure; f.bitisOzel = null; } }
        if (v.barkod) { f.barkod = v.barkod; f.hakDus = !!v.hakDus; }
        if (v.gunde && v.saatOner !== false && !(v.saatler && v.saatler.length) && dagit(v.gunde)) { f.saatler = dagit(v.gunde); f.saatOneri = true; }
        if (v.kaynak === 'cumle') f.cumle = { guc: !!v.guc, adet: v.adet != null };
        return f;
    }
    function formdan(i) {
        const t = i.takvim || { tur: 'hergun' }, f = bos();
        Object.assign(f, { ad: i.ad, katalogAd: i.ad, etkenEski: i.etken || '', etken: i.etken || '', guc: i.guc || '', form: i.form, renk: i.renk, renk2: i.renk2, renkAd: renkAdi(i.renk), adet: i.adet || 1, saatler: siraliSaat(i.saatler), talimat: i.talimat || null, stok: i.stokAcik ? String(i.stok) : '', kutuAdet: i.kutuAdet, esik: i.esik || 5, skt: i.skt || '', sktGun: i.sktGun || 30, kritik: !!i.kritik, barkod: i.barkod || '', duzenle: i.id });
        f.gun = { tur: t.tur, gunler: t.gunler ? [...t.gunler] : [], aralik: t.aralik || 2, kur: t.tur === 'kur' ? `${t.al}-${t.ara}` : '21-7' };
        if (!i.bitis) f.sure = 'suresiz';
        else { const n = K.gunFark(i.baslangic, i.bitis) + 1, s = SURELER.find(x => x[2] === n); f.sure = s ? s[0] : 'ozel'; f.bitisOzel = i.bitis; }
        f.ilkSure = f.sure; f.adim = 6; f.ilk = anlik(f);
        return f;
    }
    function durum(p) {
        if (p.f) return p.f;
        const mevcut = p.id && K.ilac(p.id);
        if (mevcut) return (p.f = formdan(mevcut));
        const f = bos(); f.ilk = anlik(f);
        const v = p.doldur || (p.ad ? { ad: p.ad } : null);
        if (v) { doldur(f, v); f.adim = p.adim || v.adim || 1; }
        return (p.f = f);
    }
    const F = () => { const t = K.tepe(); return t.ad === 'ekle' ? durum(t.p) : null; };

    /* ---------- Hesaplar ---------- */
    const etkenBul = f => f.etken || (K.KATALOG.find(k => kat(k.ad) === kat(f.ad)) || {}).etken || (K.s.ilaclar.find(i => i.id !== f.duzenle && kat(i.ad) === kat(f.ad)) || {}).etken || '';
    function uyarilar(f) {
        const digerleri = K.s.ilaclar.filter(i => i.id !== f.duzenle);
        const ad = kat(f.ad), etken = kucuk(etkenBul(f)).trim();
        const ayniAd = ad ? digerleri.find(i => kat(i.ad) === ad) : null;
        const ayniEtken = etken ? digerleri.filter(i => i !== ayniAd && i.aktif && kucuk(i.etken) === etken) : [];
        const etkenler = digerleri.filter(i => i.aktif).map(i => kucuk(i.etken)).filter(Boolean);
        const etkilesim = etken ? K.etkilesimBul([...new Set([...etkenler, etken])]).filter(r => r.a === etken || r.b === etken).map(r => { const diger = r.a === etken ? r.b : r.a; return { ...r, diger, ilac: digerleri.find(i => i.aktif && kucuk(i.etken) === diger) }; }) : [];
        return { ayniAd, ayniEtken, etkilesim };
    }
    /* Düzenlemede ad değişince etken sıfırlanır; eski etken geçerliyse kullanıcı onaylar */
    const etkenSorusu = f => (f.duzenle && f.etkenEski && !etkenBul(f) ? `<div style="height:8px"></div>${P.serit('uyari', `Adı değiştirdiniz. Etken madde hâlâ ${f.etkenEski} mi?`, { dugme: 'Evet, aynı', e: 'ek-etken-ayni' })}` : '');
    const takvimYap = f => { const g = f.gun; if (g.tur === 'gunler') return { tur: 'gunler', gunler: [...g.gunler].sort() }; if (g.tur === 'aralik') return { tur: 'aralik', aralik: g.aralik }; if (g.tur === 'kur') { const [al, ara] = g.kur.split('-').map(Number); return { tur: 'kur', al, ara }; } return { tur: 'hergun' }; };
    /* Yeni ilaçta bugünün şu dakikadan önceki saatleri plana girmez (ilkDk); kayıt yazılmaz. Bütün saatler geçtiyse başlangıç yarındır. */
    const simdiDk = () => Math.floor(K.simdiDk());
    const baslangicBul = f => (f.saatler.length && f.saatler.every(s => K.saatDk(s) < simdiDk()) ? K.gunEkle(K.bugun(), 1) : K.bugun());
    const bitisBul = (f, bas) => {
        if (f.sure === 'suresiz') return null;
        if (f.sure === 'ozel') return f.ozelGun ? K.gunEkle(bas, f.ozelGun - 1) : f.bitisOzel;
        return K.gunEkle(f.duzenle && f.sure !== f.ilkSure ? K.bugun() : bas, Number(f.sure) - 1);
    };
    function ilkDoz(f) {
        const mevcut = f.duzenle && K.ilac(f.duzenle), bas = mevcut ? mevcut.baslangic : baslangicBul(f);
        const tmp = { baslangic: bas, bitis: bitisBul(f, bas), takvim: takvimYap(f) }, bugun = K.bugun(), an = K.simdiDk();
        for (let g = 0; g < 400; g++) {
            const t = K.gunEkle(bugun, g);
            if (!K.gunUyar(tmp, t)) continue;
            const sa = siraliSaat(f.saatler).filter(s => g > 0 || (f.duzenle ? K.saatDk(s) > an : K.saatDk(s) >= simdiDk()));
            if (sa.length) return { tarih: t, saat: sa[0], saatler: sa };
        }
        return null;
    }
    const gecenSaatler = f => { if (f.duzenle) return []; const bas = baslangicBul(f), t = K.bugun(); if (bas !== t || !K.gunUyar({ baslangic: bas, bitis: bitisBul(f, bas), takvim: takvimYap(f) }, t)) return []; return siraliSaat(f.saatler).filter(s => K.saatDk(s) < simdiDk()); };
    const gunYaz = f => { const g = f.gun; if (g.tur === 'gunler') return GUN_SIRA.filter(x => g.gunler.includes(x)).map(x => K.GUNKISA[x]).join(', '); if (g.tur === 'aralik') return `${g.aralik} günde bir`; if (g.tur === 'kur') return (KURLAR.find(k => k[0] === g.kur) || [0, `${g.kur.split('-')[0]} gün al, ${g.kur.split('-')[1]} gün ara`])[1].toLocaleLowerCase('tr'); return 'her gün'; };
    const sureYazi = f => f.sure === 'suresiz' ? 'süresiz' : f.sure === 'ozel' ? (f.ozelGun ? `${f.ozelGun} gün boyunca` : `${K.tarihYaz(f.bitisOzel, false)} tarihine kadar`) : (SURELER.find(s => s[0] === f.sure) || [0, ''])[1] + ' boyunca';
    const dozMetin = f => (f.adet == null ? f.guc.trim() : `${f.guc.trim() ? f.guc.trim() + ', ' : ''}${adetYazi(f.adet, f.form).toLocaleLowerCase('tr')}`);
    const gozAdlari = f => { const a = [...new Set(f.saatler.map(gozAd))]; return a.length > 1 ? `${a.slice(0, -1).join(', ')} ve ${a[a.length - 1]}` : a.join(''); };
    const gecerli = f => ({
        1: f.ad.trim().length >= 2,
        2: adetGecerli(f.adet, f.form),
        3: f.saatler.length > 0 && (f.gun.tur !== 'gunler' || f.gun.gunler.length > 0),
        4: !!f.talimat,
        5: stokGecerli(f) && sktGecerli(f),
        6: true,
    })[f.adim];
    const stokGecerli = f => f.stok === '' || /^\d{1,4}$/.test(f.stok);
    const sktGecerli = f => !f.skt || f.skt >= K.bugun();
    const gozlerden = f => K.DILIMLER.map(dl => { const ds = siraliSaat(f.saatler).filter(s => K.dilim(s) === dl.id).map(s => ({ ilac: f, saat: s, durum: 'bekliyor' })); return { ...dl, dozlar: ds, durum: ds.length ? 'bekliyor' : 'yok', alinan: 0, toplam: ds.length }; });

    /* İlacı kayda dönüştür. f: form durumu. */
    function ilacYap(f, mevcut) {
        const bas = mevcut ? mevcut.baslangic : baslangicBul(f), stokAcik = f.stok !== '', stok = Number(f.stok) || 0;
        const o = {
            id: mevcut ? mevcut.id : yeniId(f.ad), ad: buyukIlk(f.ad), etken: etkenBul(f), guc: f.guc.trim(), form: f.form, renk: f.renk, renk2: f.renk2, adet: f.adet,
            saatler: siraliSaat(f.saatler), talimat: f.talimat || 'any_time', stokAcik, stok, kutuAdet: Math.max(Number(f.kutuAdet) || 0, stok) || 30, esik: f.esik,
            aktif: mevcut ? mevcut.aktif : true, kritik: f.kritik, takvim: takvimYap(f), baslangic: bas, bitis: mevcut && f.sure === f.ilkSure ? mevcut.bitis : bitisBul(f, bas),
            skt: f.skt || null, sktGun: f.sktGun, kategori: mevcut ? mevcut.kategori : 'other', titresim: mevcut ? mevcut.titresim : 'default',
        };
        if (f.barkod) o.barkod = f.barkod;
        return o;
    }
    /* Yeni ilaç: eklendiği dakikadan önceki saatler plan sayılmaz (ilkDk). Geçmiş saate "atlandı" ya da başka kayıt yazılmaz:
       kullanıcının o dozu zaten almış olması mümkündür, uygulama bilmez. */
    function ekleIlac(f) {
        const o = ilacYap(f);
        o.ilkDk = simdiDk();
        K.s.ilaclar.push(o);
        if (f.hakDus && !K.s.premium) K.s.barkodHak = Math.max(0, hak() - 1); /* ücretsiz tarama hakkı ilaç kaydedilince düşer */
        return o;
    }

    /* ---------- Üst bölüm: başlık, ilerleme, canlı hap önizlemesi ---------- */
    function onizle(f) {
        /* Adım 1'de ad yazılmadan önizleme çizilmez: başlık soru ve alan zaten aynı şeyi söylüyor */
        if (f.adim === 1 && !f.ad.trim()) return '';
        const ad = f.ad.trim() ? kac(f.ad.trim()) : '<span style="opacity:.8">İlacın adı</span>';
        const parca = [];
        if (f.adim >= 2) { parca.push(dozMetin(f)); if (f.saatler.length) parca.push(f.gun.tur === 'hergun' ? `günde ${f.saatler.length} kez` : `${gunYaz(f)}, günde ${f.saatler.length} kez`); if (f.talimat && f.talimat !== 'any_time') parca.push(K.TALIMAT[f.talimat].toLocaleLowerCase('tr')); }
        const detay = parca.length ? kac(buyukIlk(parca.join(', '))) : kac(etkenBul(f));
        const kutu = f.saatler.length && f.adim !== 3 ? `<div class="ek-mini" inert>${P.kutu(gozlerden(f), { e: 'ek-bos' })}</div><p class="gizli-okuyucu">Bu ilaç şu gözlere düşer: ${gozAdlari(f)}.</p>` : '';
        return `<div class="ek-onizle kutu-zemin" aria-live="polite"><div class="ek-onsatir"><span class="ek-onhap">${hapOnizle(f)}</span><div style="min-width:0"><div class="ek-onad">${ad}</div><div class="ek-ondetay">${detay}</div></div></div>${kutu}</div>`;
    }
    function ust(f) {
        const duz = !!f.duzenle;
        return `<header class="ek-ust" style="position:${K.s.ayar.kolay || (K.s.ayar.yaziOlcek || 1) > 1.15 ? 'static' : 'sticky'}"><div class="ek-bas"><button class="ikon-dugme" data-e="geri" aria-label="${f.adim === 1 && !duz && !f.ozetten ? 'Kapat' : 'Geri'}">${P.ikon(f.adim === 1 && !duz && !f.ozetten ? 'kapat' : 'geri')}</button><div class="orta"><h1>${duz ? 'İlacı düzenle' : 'Yeni ilaç'}</h1>${duz ? '' : `<p>Adım ${f.adim} / 6</p>`}</div></div>${duz ? '<div style="height:8px"></div>' : `<div class="ek-ilerle" role="progressbar" aria-valuemin="1" aria-valuemax="6" aria-valuenow="${f.adim}" aria-label="Adım ${f.adim} / 6">${[1, 2, 3, 4, 5, 6].map(n => `<i class="${n <= f.adim ? 'd' : ''}"></i>`).join('')}</div>`}${onizle(f)}</header>`;
    }

    /* ---------- Adımlar ---------- */
    function adim1(f) {
        const q = kat(f.ad);
        const oneri = q.length >= 2 ? K.KATALOG.map((k, i) => [k, i]).filter(([k]) => kat(k.ad).includes(q) || kat(k.etken).includes(q)).slice(0, 5) : [];
        const mevcut = q.length >= 2 ? K.s.ilaclar.find(i => i.id !== f.duzenle && kat(i.ad) === q) : null;
        let h = `<div class="ek-icerik ek-ad1"><h2 class="ek-soru">${f.duzenle ? 'İlacın adı nedir?' : 'Hangi ilacı ekliyorsunuz?'}</h2>${P.alan('İlacın adı', 'ek-ad', f.ad, { g: 'ek-ad-yaz', enter: 'ek-ileri', yer: 'Örneğin Parol', enCok: 60 })}</div>`;
        h += etkenSorusu(f);
        if (mevcut) h += P.serit('uyari', `${mevcut.ad} listenizde zaten var${mevcut.aktif ? '' : ' ve duraklatılmış'}.`, { dugme: 'Aç', e: 'ilac-ac', x: mevcut.id });
        if (oneri.length) h += P.bolum('Öneriler') + P.grup(oneri.map(([k, i]) => P.satir({ on: P.hapKutu(k, 44), ad: k.ad, alt: `${k.etken}, ${k.guc}`, e: 'ek-oneri', x: String(i), ok: false })));
        else if (q.length >= 2) h += `<p class="ek-ipucu" style="padding:0 20px">Listede yok. Adı yazdığınız gibi eklenir; gücü ve biçimi sonraki adımda seçersiniz.</p>`;
        if (q.length < 2 && !f.duzenle) {
            h += P.bolum('Ya da şöyle bulun') + P.grup([
                P.satir({ ikon: 'barkod', ad: 'Barkodu tara', alt: 'Kutunun arkasındaki çizgiler', e: 'ek-barkod' }),
                P.satir({ ikon: 'kamera', ad: 'Kutuyu fotoğrafla', alt: 'Yapay zekâ adı ve gücü okur', e: 'ek-tara' }),
                P.satir({ ikon: 'belge', ad: 'E-reçeteden ekle', alt: 'SMS ya da reçete kodunu yapıştırın', e: 'ek-erecete' }),
                P.satir({ ikon: 'kalem', ad: 'Cümleyle yaz', alt: 'Örneğin: sabah akşam tok karnına Parol', e: 'ek-cumle' }),
            ]);
        }
        return h;
    }
    function adim2(f) {
        const forms = K.FORMLAR.map(([x]) => `<button class="ek-form ${f.form === x ? 'secili' : ''}" role="radio" aria-checked="${f.form === x}" data-e="ek-form" data-x="${x}">${P.hap({ form: x, renk: f.renk, renk2: f.renk2 }, 44)}<span>${FAD[x]}</span>${f.form === x ? P.goz('dolu', 20) : ''}</button>`).join('');
        const renkler = K.HAPRENK.map(([r, r2, ad]) => { const koyu = /^#(?:ef5b5b|b48ad8|b98a63|f6a53c)/i.test(r); return `<button class="ek-renk ${f.renk === r ? 'secili' : ''}" role="radio" aria-checked="${f.renk === r}" aria-label="${ad}" style="background:${r}" data-e="ek-renk" data-x="${r}">${f.renk === r ? `<span style="color:${koyu ? '#fff' : '#10201d'};display:grid">${P.ikon('tik', 24)}</span>` : ''}</button>`; }).join('');
        const oneri = f.oneriGuc && f.guc.trim() !== f.oneriGuc ? bilgiSerit(`Listede ${f.oneriGuc} görünüyor. Kutunuzdaki yazıyla aynı mı?`, { dugme: 'Evet, aynı', e: 'ek-oneri-guc' }) : '';
        /* Cümleden okunan güç ve adet burada gösterilir: kutudaki yazıyla karşılaştırılır */
        const okunan = [f.cumle && f.cumle.guc && f.guc.trim() ? `güç ${f.guc.trim()}` : '', f.cumle && f.cumle.adet && f.adet != null ? `adet ${adetYazi(f.adet, f.form).toLocaleLowerCase('tr')}` : ''].filter(Boolean);
        const cumleNot = okunan.length ? bilgiSerit(`Cümlenizden okunan: ${okunan.join(', ')}. Kutudaki yazıyla karşılaştırın.`) : '';
        const min = adetAdim(f.form), ust = adetUst(f.form), ad = f.adet == null;
        return `<div class="ek-icerik"><h2 class="ek-soru">İlaç nasıl görünüyor?</h2><p class="ek-ipucu">Kutudaki yazıya ve hapın kendisine bakın.</p>${P.alan('Güç (kutuda yazan)', 'ek-guc', f.guc, { g: 'ek-guc-yaz', yer: 'Örneğin 500 mg', enCok: 20 })}</div>${oneri}${cumleNot}
        ${P.bolum('Bir defada kaç adet?', YARIM_FORM.includes(f.form) ? 'Yarım da olur' : '')}${P.grup(`<div class="ek-adet"><button class="ikon-dugme" data-e="ek-adet" data-x="-1" aria-label="${YARIM_FORM.includes(f.form) ? 'Yarım azalt' : 'Bir azalt'}" ${ad || f.adet <= min ? 'disabled' : ''}>${P.ikon('eksi')}</button><div class="deger" aria-live="polite"><b ${ad ? 'class="ek-eksik"' : ''}>${ad ? 'Seçilmedi' : buyukIlk(K.adetYaz(f.adet))}</b><span>${K.BIRIM[f.form]}</span></div><button class="ikon-dugme" data-e="ek-adet" data-x="1" aria-label="${YARIM_FORM.includes(f.form) ? 'Yarım artır' : 'Bir artır'}" ${!ad && f.adet >= ust ? 'disabled' : ''}>${P.ikon('arti')}</button></div>`)}${ad ? `<div style="height:12px"></div>${P.serit('uyari', 'Kaç adet alacağınızı seçin. Kutudaki yazıya ya da doktorunuza bakın.')}` : ''}
        ${P.bolum('Biçimi', FAD[f.form])}<div class="ek-formlar" role="radiogroup" aria-label="Biçim">${forms}</div>
        ${P.bolum('Rengi', f.renkAd)}<div class="ek-renkler" role="radiogroup" aria-label="Hap rengi">${renkler}</div>`;
    }
    const saatSatiri = s => `<div class="ek-sat"><button class="gov" data-e="ek-saat" data-x="${s}" aria-label="${s} saatini değiştir">${P.goz('dolu')}<span class="orta"><span class="ad sayi">${s}</span><span class="alt-yazi">${gozAd(s)}</span></span><span class="alt-yazi" style="flex:none">Değiştir</span></button><button class="ikon-dugme sade" data-e="ek-saat-sil" data-x="${s}" aria-label="${s} saatini çıkar">${P.ikon('kapat')}</button></div>`;
    function adim3(f) {
        const g = f.gun, kurlar = KURLAR.some(k => k[0] === g.kur) ? KURLAR : [...KURLAR, [g.kur, `${g.kur.split('-')[0]} gün al, ${g.kur.split('-')[1]} gün ara`]];
        const sureler = f.sure === 'ozel' ? [...SURELER.map(s => [s[0], s[1]]), ['ozel', f.ozelGun ? `${f.ozelGun} gün` : `${K.tarihYaz(f.bitisOzel, false)} tarihine kadar`]] : SURELER.map(s => [s[0], s[1]]);
        const dk = ilkDoz(f), gec = gecenSaatler(f);
        let h = `<div class="ek-icerik"><h2 class="ek-soru">Ne zaman alacaksınız?</h2><p class="ek-ipucu">Kutunuzun gözlerine dokunarak saat ekleyin ya da çıkarın.</p></div>
        <div class="kutu-zemin ek-kutublok">${P.kutu(gozlerden(f), { e: 'ek-goz' })}<p>Boş göz: o vakitte doz yok. Dolu göz: o vakitte ilaç var.</p></div>`;
        if (f.saatler.length) h += P.bolum('Saatler') + P.grup([...siraliSaat(f.saatler).map(saatSatiri), P.satir({ ikon: 'arti', ad: 'Bir saat daha ekle', e: 'ek-saat-ekle', ok: false })]);
        else h += `<div style="height:14px"></div>${P.serit('uyari', 'Devam etmek için en az bir göze dokunup saat ekleyin.')}`;
        if (f.saatler.length) h += `<div style="height:12px"></div>${bilgiSerit(f.saatOneri ? 'Saatler gün düzeninizden önerildi. Doz saatini doktorunuza ya da eczacınıza sorun; değiştirmek için saate dokunun.' : 'Doz saatlerini doktorunuzun ya da eczacınızın söylediği gibi girin.')}`;
        if (f.saatler.length && dk) h += `<div style="height:12px"></div>${bilgiSerit(`İlk doz ${gunMetni(dk.tarih)} ${dk.saat}.${gec.length ? ` Bugün ${saatYazi(gec)} geçti, ${gec.length > 1 ? 'bu saatler' : 'bu saat'} plana girmez.` : ''}`)}`;
        h += `${P.bolum('Hangi günler?')}<div class="ic">${P.cipler([['hergun', 'Her gün'], ['gunler', 'Belirli günler'], ['aralik', 'Gün aşırı'], ['kur', 'Kür']], g.tur, 'ek-gun-tur', { ad: 'Günler' })}</div>`;
        if (g.tur === 'gunler') h += `<div class="ic" style="margin-top:12px"><div class="cipler">${GUN_SIRA.map(x => P.cip(K.GUNLER[x], g.gunler.includes(x), { e: 'ek-gun', x: String(x), coklu: true })).join('')}</div></div>${g.gunler.length ? '' : `<div style="height:12px"></div>${P.serit('uyari', 'En az bir gün seçin.')}`}`;
        if (g.tur === 'aralik') h += `<div class="ic" style="margin-top:12px">${P.cipler(ARALIKLAR.map(n => [n, `${n} günde bir`]), g.aralik, 'ek-aralik', { ad: 'Aralık' })}</div>`;
        if (g.tur === 'kur') h += `<div style="margin-top:12px">${P.secenekler(kurlar, g.kur, 'ek-kur')}</div>`;
        h += `${P.bolum('Ne kadar süre?')}<div class="ic">${P.cipler(sureler, f.sure, 'ek-sure', { ad: 'Süre' })}</div>`;
        return h;
    }
    const adim4 = f => `<div class="ek-icerik"><h2 class="ek-soru">Nasıl alınacak?</h2><p class="ek-ipucu">Doktorunuzun ya da eczacınızın söylediğini seçin. Emin değilseniz onlara sorun.</p></div>${P.secenekler(TALIMAT_SIRA.map(x => [x, K.TALIMAT[x]]), f.talimat, 'ek-talimat')}${f.talimat ? '' : `<div style="height:12px"></div>${P.serit('uyari', 'Devam etmek için bir seçenek seçin.')}`}`;
    function adim5(f) {
        const stokSayi = Number(f.stok), birim = K.BIRIM[f.form], tmp = { saatler: f.saatler, takvim: takvimYap(f), adet: f.adet, stokAcik: true, stok: stokSayi };
        const stokVar = f.stok !== '' && stokGecerli(f);
        const eksiBilgi = stokVar ? `${P.stokYazi({ ...tmp, form: f.form, aktif: true })}.${stokSayi > 0 && stokSayi <= f.esik ? ' Zaten uyarı sınırının altında, hemen haber verilir.' : ''}${stokSayi <= 0 ? ' Yeni kutu almanız gerekir.' : ''}` : 'Boş bırakırsanız stok takip edilmez.';
        const boyutlar = [10, 14, 20, 28, 30, 60, 90, 100];
        let h = `<div class="ek-icerik"><h2 class="ek-soru">Kutuda kaç tane var?</h2><p class="ek-ipucu">Azalınca size haber veririz. İsterseniz sonra da ekleyebilirsiniz.</p>${P.alan(`Kalan adet (${birim})`, 'ek-stok', f.stok, { kip: 'numeric', enCok: 4, g: 'ek-stok-yaz', yer: 'Örneğin 30', hata: stokGecerli(f) ? '' : 'Yalnız rakam yazın.' })}</div>
        <div style="padding:0 0 4px">${P.cipler(boyutlar.map(n => [n, String(n)]), f.stok, 'ek-boyut', { yatay: true, ad: 'Sık kutu boyutları' })}</div><p class="ek-ipucu" style="padding:8px 20px 0">${eksiBilgi}</p>`;
        if (f.stok !== '' && stokGecerli(f)) h += `${P.bolum('Uyarı sınırı')}${P.grup(`<div class="ek-adet"><button class="ikon-dugme" data-e="ek-esik" data-x="-1" aria-label="Sınırı azalt" ${f.esik <= 1 ? 'disabled' : ''}>${P.ikon('eksi')}</button><div class="deger" aria-live="polite"><b>${f.esik}</b><span>${birim} kalınca haber ver</span></div><button class="ikon-dugme" data-e="ek-esik" data-x="1" aria-label="Sınırı artır" ${f.esik >= 50 ? 'disabled' : ''}>${P.ikon('arti')}</button></div>`)}`;
        h += `${P.bolum('Son kullanma tarihi', 'İsteğe bağlı')}<div class="ic">${P.alan('Kutunun üzerinde yazan tarih', 'ek-skt', f.skt, { tur: 'date', g: 'ek-skt-yaz', hata: sktGecerli(f) ? '' : 'Bu tarih geçmiş. Kutudaki tarihi kontrol edin.' })}</div>`;
        if (f.skt && sktGecerli(f)) h += `<div class="ic">${P.cipler(SKT_GUN, f.sktGun, 'ek-skt-gun', { yatay: true, ad: 'Ne zaman hatırlatılsın' })}</div><p class="ek-ipucu" style="padding:8px 20px 0">Son kullanma tarihinden ${f.sktGun} gün önce haber verilir.</p>`;
        h += `<div style="height:14px"></div>${P.grup([P.anahtar({ ikon: 'kalp', ad: 'Hayati ilaç', alt: f.kritik ? 'Açık. Alarm daha yüksek sesle ve ısrarla çalar.' : 'Kapalı. Normal alarm çalar.', acik: f.kritik, e: 'ek-kritik' })])}
        <div class="ic" style="padding-top:14px">${P.dugme('Şimdi değil', { tur: 'metin', e: 'ek-simdi-degil', sinif: 'tam' })}</div>`;
        return h;
    }
    function adim6(f) {
        const u = uyarilar(f), dk = ilkDoz(f), gec = gecenSaatler(f), duz = !!f.duzenle;
        let uy = etkenSorusu(f);
        if (u.ayniAd) uy += P.serit('uyari', `${u.ayniAd.ad} listenizde zaten var. İkisini birlikte almak çift doz olabilir.`, { ikon: 'uyari' });
        if (u.ayniEtken.length) uy += P.serit('uyari', `${u.ayniEtken.map(i => i.ad).join(' ve ')} ile aynı etken madde (${etkenBul(f)}). Birlikte almak çift doz olabilir. Doktorunuza ya da eczacınıza sorun.`);
        for (const e of u.etkilesim) uy += P.serit('etkilesim', `${e.duzey === 'yuksek' ? 'Yüksek risk' : 'Orta risk'}: ${buyukIlk(f.ad)} ve ${e.ilac ? e.ilac.ad : e.diger}. ${e.metin} Doktorunuza ya da eczacınıza sorun.`, { tur: '' });
        const ayniSaat = K.s.ilaclar.filter(i => i.id !== f.duzenle && i.aktif && i.saatler.some(s => f.saatler.includes(s)));
        const satirlar = [
            P.satir({ ikon: 'hap', ad: 'İlaç', alt: `${buyukIlk(f.ad)}${etkenBul(f) ? `, ${etkenBul(f)}` : ''}`, e: 'ek-adim', x: '1' }),
            P.satir({ on: P.hapKutu({ form: f.form, renk: f.renk, renk2: f.renk2 }, 44), ad: 'Görünüm', alt: `${dozMetin(f)}, ${f.renkAd.toLocaleLowerCase('tr')} ${FAD[f.form].toLocaleLowerCase('tr')}`, e: 'ek-adim', x: '2' }),
            P.satir({ ikon: 'saat', ad: 'Zaman', alt: `Günde ${f.saatler.length} kez, ${saatYazi(siraliSaat(f.saatler))}. ${buyukIlk(gunYaz(f))}, ${sureYazi(f)}.`, e: 'ek-adim', x: '3' }),
            P.satir({ ikon: 'bilgi', ad: 'Nasıl alınır', alt: K.TALIMAT[f.talimat], e: 'ek-adim', x: '4' }),
            P.satir({ ikon: 'kutu', ad: 'Kutuda', alt: f.stok === '' ? `Stok takip edilmiyor.${f.kritik ? ' Hayati ilaç.' : ''}` : `${Number(f.stok) <= 0 ? 'Stok bitti' : `${f.stok} ${K.BIRIM[f.form]}`}, ${f.esik} ${K.BIRIM[f.form]} kalınca haber verilir.${f.skt ? ` Son kullanma ${K.tarihYaz(f.skt, false)}.` : ''}${f.kritik ? ' Hayati ilaç.' : ''}`, e: 'ek-adim', x: '5' }),
        ];
        return `<div class="ek-icerik"><h2 class="ek-soru">${duz ? 'Neyi değiştirmek istersiniz?' : 'Her şey doğru mu?'}</h2><p class="ek-ipucu">${duz ? 'Bir satıra dokunun, ilgili adım açılır.' : 'Düzeltmek için satıra dokunun.'}</p></div>
        ${uy ? P.bolum('Dikkat edin') + uy : ''}${P.grup(satirlar)}
        ${dk ? `<div style="height:12px"></div>${bilgiSerit(`${duz ? 'Sonraki doz' : 'İlk doz'} ${gunMetni(dk.tarih)} ${dk.saat}.${gec.length ? ` Bugün ${saatYazi(gec)} geçti, ${gec.length > 1 ? 'bu saatler' : 'bu saat'} plana girmez.` : ''}${ayniSaat.length && dk ? ` ${ayniSaat[0].ad} ile aynı saatte olanlar tek pencerede görünür.` : ''}`)}` : ''}`;
    }
    const BITTI = f => { const b = f.kaydedildi; return `<div class="ek-bitti"><span class="ek-onhap kutu-zemin">${P.hap({ form: f.form, renk: f.renk, renk2: f.renk2 }, 80)}</span><h2>${kac(b.ad)} eklendi</h2><p>${b.dk ? `İlk doz ${gunMetni(b.dk.tarih)} ${b.dk.saat}. Kutunuzda ${kac(b.goz)} ${b.gozSayi > 1 ? 'gözlerinde' : 'gözünde'} görünür.` : 'Planda doz günü bulunamadı. Günleri ilacın sayfasından kontrol edin.'}</p>${b.haber.length ? `<p style="color:var(--basari);font-weight:600">${kac(b.haber.join(', '))} bilgilendirildi.</p>` : ''}</div><div style="height:22px"></div>${P.grup([P.satir({ ikon: 'paylas', ad: 'Yakınınıza haber verin', alt: K.s.bakicilar.length ? 'Seçtiğiniz yakınınıza bildirim gider' : 'Mesajla ya da Aile ekranından yakın ekleyerek', e: 'ek-haber' }), P.satir({ ikon: 'arti', ad: 'Başka ilaç ekle', alt: 'Boş bir formla yeniden başlar', e: 'ek-yeni' }), P.satir({ ikon: 'kutu', ad: 'Bugünün kutusuna bak', e: 'sekme', x: 'bugun' })])}${K.s.kullanici.misafir ? '<p class="ikincil-yazi" style="padding:14px 24px 0;text-align:center">İlaçlar yalnız bu telefonda saklanır.</p>' : ''}`; };

    K.ekran('ekle', {
        altli: true,
        ciz(p) {
            const f = durum(p);
            if (f.kaydedildi) return `<header class="ek-ust" style="position:${K.s.ayar.kolay || (K.s.ayar.yaziOlcek || 1) > 1.15 ? 'static' : 'sticky'}"><div class="ek-bas"><div class="orta"><h1>Yeni ilaç</h1></div></div></header>${BITTI(f)}`;
            return ust(f) + ({ 1: adim1, 2: adim2, 3: adim3, 4: adim4, 5: adim5, 6: adim6 })[f.adim](f);
        },
        alt(p) {
            const f = durum(p);
            if (f.kaydedildi) return P.dugme('Tamam', { e: 'ek-tamam', sinif: 'tam' });
            if (f.duzenle && f.adim === 6 && !f.ozetten) return `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'geri', sinif: 'dar' })}${P.dugme('Değişiklikleri kaydet', { e: 'ek-ileri', sinif: 'tam' })}`;
            const geri = f.adim > 1 || f.ozetten ? P.dugme('Geri', { tur: 'ikincil', e: 'geri', sinif: 'dar' }) : '';
            const ad = f.adim === 6 ? (f.duzenle ? 'Değişiklikleri kaydet' : 'İlacı ekle') : f.ozetten ? 'Özete dön' : 'Devam et';
            return geri + P.dugme(ad, { e: 'ek-ileri', kapali: !gecerli(f), sinif: 'tam' });
        },
        geri(p) {
            const f = durum(p);
            if (f.kaydedildi || f.cik) return;
            if (f.ozetten) { f.adim = 6; f.ozetten = false; K.ciz(); ustuneKaydir(); return false; }
            if (f.adim > 1 && !(f.duzenle && f.adim === 6)) { f.adim--; K.ciz(); ustuneKaydir(); return false; }
            if (degisti(f)) { cikisSor(f); return false; }
        },
    });

    function cikisSor(f) {
        if (!f.duzenle) {
            K.onay({ baslik: 'Ekleme yarım kaldı', metin: 'Çıkarsanız yazdıklarınız silinir ve ilaç eklenmez.', evet: 'Çık', hayir: 'Eklemeye devam et', vurguHayir: true }).then(ok => { if (ok) { f.cik = true; K.geri(); } });
            return;
        }
        K.sheet({
            baslik: 'Değişiklikler kaydedilsin mi?', dikey: true,
            icerik: '<p>Bu ilacın bilgilerini değiştirdiniz. Kaydetmeden çıkarsanız değişiklikler silinir.</p>',
            alt: `${P.dugme('Kaydet', { e: 'ek-duz-kaydet' })}${P.dugme('Kaydetmeden çık', { tur: 'ikincil', e: 'ek-duz-cik' })}${P.dugme('Düzenlemeye dön', { tur: 'metin', e: 'sheet-kapat' })}`,
        });
    }

    /* ---------- Kaydetme ---------- */
    async function kaydet(f) {
        const u = uyarilar(f), mevcut = f.duzenle && K.ilac(f.duzenle), satir = [];
        if (!mevcut) {
            if (u.ayniAd) satir.push(`${u.ayniAd.ad} zaten listenizde. Ayrı bir ilaç olarak eklenirse çift doz alma riski doğar.`);
            else if (u.ayniEtken.length) satir.push(`${u.ayniEtken.map(i => i.ad).join(' ve ')} ile aynı etken madde (${etkenBul(f)}). İkisini birlikte almak çift doz olabilir.`);
        }
        for (const e of u.etkilesim.filter(x => x.duzey === 'yuksek')) satir.push(`${buyukIlk(f.ad)} ve ${e.ilac ? e.ilac.ad : e.diger}: ${e.metin}`);
        if (satir.length) {
            const ok = await K.onay({ baslik: 'Yine de eklensin mi?', metin: `${satir.join('\n\n')}\n\nDoktorunuza ya da eczacınıza sorun.`, evet: mevcut ? 'Yine de kaydet' : 'Yine de ekle', hayir: 'Vazgeç', vurguHayir: true });
            if (!ok) return;
        }
        if (mevcut) {
            const eski = JSON.parse(JSON.stringify(mevcut)), yeni = ilacYap(f, mevcut), bugun = K.bugun();
            /* Bugünün kaydı ve ertelemesi saatle birlikte taşınır (ilaç sayfasındaki "Saati değiştir" ile aynı) */
            const onKayit = JSON.parse(JSON.stringify(K.s.kayit)), onErtele = JSON.parse(JSON.stringify(K.s.ertele)), onek = `${mevcut.id}|${bugun}|`;
            Object.assign(mevcut, yeni);
            K.saatTasi(mevcut.id, eski.saatler, yeni.saatler);
            f.cik = true; K.geri(); K.yenile();
            K.snack(`${mevcut.ad} güncellendi.`, {
                eylem: 'Geri al', sure: 10,
                fn: () => {
                    Object.keys(mevcut).forEach(k => delete mevcut[k]); Object.assign(mevcut, eski);
                    for (const [kap, once] of [[K.s.kayit, onKayit], [K.s.ertele, onErtele]]) { Object.keys(kap).filter(k => k.startsWith(onek)).forEach(k => delete kap[k]); Object.keys(once).filter(k => k.startsWith(onek)).forEach(k => { kap[k] = once[k]; }); }
                    K.yenile(); K.snack('Değişiklik geri alındı.');
                },
            });
            return;
        }
        const o = ekleIlac(f), dk = ilkDoz(f), ilkGoz = { saatler: dk ? dk.saatler : f.saatler };
        f.kaydedildi = { ad: o.ad, id: o.id, dk, goz: gozAdlari(ilkGoz) || 'ilgili', gozSayi: new Set(ilkGoz.saatler.map(gozAd)).size, haber: [], secim: [] };
        K.titret(30);
        K.yenile(); ustuneKaydir();
    }

    /* ---------- Eylemler: ekle ---------- */
    K.eylem({
        'ek-bos': () => {},
        /* Ad listedeki adla (ya da düzenlenen ilacın adıyla) uyuşmuyorsa etken ve önerilen güç temizlenir; düzenlemede eski etken sorulur */
        'ek-ad-yaz': v => { const f = F(); if (!f) return; f.ad = v; if (f.katalogAd && kat(v) !== kat(f.katalogAd)) { f.etken = ''; f.oneriGuc = ''; f.katalogAd = ''; } K.ciz(); },
        'ek-etken-ayni': () => { const f = F(); if (!f || !f.etkenEski) return; f.etken = f.etkenEski; f.katalogAd = f.ad; K.ciz(); },
        'ek-oneri': x => { const f = F(), k = K.KATALOG[Number(x)]; if (!f || !k) return; doldur(f, { ad: k.ad, etken: k.etken, oneriGuc: k.guc, form: k.form, renk: k.renk, renk2: k.renk2 }); if (!f.ozetten) f.adim = 2; else { f.adim = 6; f.ozetten = false; } K.ciz(); ustuneKaydir(); },
        'ek-ileri': () => {
            const f = F(); if (!f || f.kaydedildi) return;
            if (!gecerli(f)) { K.snack(f.adim === 1 ? 'İlacın adını yazın.' : 'Önce bu adımdaki eksiği tamamlayın.'); return; }
            if (f.adim === 6) { kaydet(f); return; }
            if (f.ozetten) { f.adim = 6; f.ozetten = false; } else f.adim++;
            K.ciz(); ustuneKaydir();
        },
        'ek-adim': x => { const f = F(); if (!f) return; f.adim = Number(x); f.ozetten = true; K.ciz(); ustuneKaydir(); },
        'ek-barkod': () => K.git('barkod'),
        'ek-tara': () => K.git('tara'),
        'ek-erecete': () => K.git('erecete'),
        'ek-cumle': () => cumleAc(v => { const f = F(); if (!f) return; doldur(f, v); f.adim = 2; K.ciz(); ustuneKaydir(); }),
        'ek-guc-yaz': v => { const f = F(); if (f) { f.guc = v; const b = document.querySelector('.ek-onizle'); if (b) K.ciz(); } },
        'ek-oneri-guc': () => { const f = F(); if (f) { f.guc = f.oneriGuc; K.ciz(); } },
        'ek-adet': x => { const f = F(); if (!f) return; const a = adetAdim(f.form), yon = Number(x) > 0 ? 1 : -1; f.adet = f.adet == null ? 1 : Math.max(a, Math.min(adetUst(f.form), f.adet + yon * a)); K.ciz(); },
        'ek-form': x => { const f = F(); if (f) { f.form = x; adetUyar(f); K.ciz(); } },
        'ek-renk': x => { const f = F(); if (!f) return; const r = K.HAPRENK.find(y => y[0] === x); if (r) { f.renk = r[0]; f.renk2 = r[1]; f.renkAd = r[2]; K.ciz(); } },
        'ek-goz': async x => {
            const f = F(); if (!f) return;
            if (f.saatler.some(s => K.dilim(s) === x)) {
                const onceki = f.saatler.slice(); f.saatler = f.saatler.filter(s => K.dilim(s) !== x); f.saatOneri = false; K.ciz();
                K.snack(`${(K.DILIMLER.find(d => d.id === x) || {}).ad} gözü boşaltıldı.`, { eylem: 'Geri al', sure: 6, fn: () => { f.saatler = onceki; K.ciz(); } });
                return;
            }
            const s = await K.saatSor(`${(K.DILIMLER.find(d => d.id === x) || {}).ad} saati`, onerilen(x));
            if (s) saatEkle(f, s);
        },
        'ek-saat': async x => { const f = F(); if (!f) return; const s = await K.saatSor('Saati değiştir', x, f.duzenle ? 'Değiştirmeden önce doktorunuza ya da eczacınıza sorun.' : ''); if (!s || s === x) return; if (f.saatler.includes(s)) { K.snack(`${s} saati zaten var.`); return; } f.saatler = siraliSaat(f.saatler.map(a => (a === x ? s : a))); f.saatOneri = false; K.ciz(); },
        'ek-saat-ekle': async () => { const f = F(); if (!f) return; const son = siraliSaat(f.saatler).pop() || '08:00'; const s = await K.saatSor('Yeni saat', K.dkSaat(K.saatDk(son) + 120)); if (s) saatEkle(f, s); },
        'ek-saat-sil': x => { const f = F(); if (!f) return; const onceki = f.saatler.slice(); f.saatler = f.saatler.filter(s => s !== x); f.saatOneri = false; K.ciz(); K.snack(`${x} saati çıkarıldı.`, { eylem: 'Geri al', sure: 6, fn: () => { f.saatler = onceki; K.ciz(); } }); },
        'ek-gun-tur': x => { const f = F(); if (f) { f.gun.tur = x; K.ciz(); } },
        'ek-gun': x => { const f = F(); if (!f) return; const n = Number(x), g = f.gun.gunler; f.gun.gunler = g.includes(n) ? g.filter(y => y !== n) : [...g, n]; K.ciz(); },
        'ek-aralik': x => { const f = F(); if (f) { f.gun.aralik = Number(x); K.ciz(); } },
        'ek-kur': x => { const f = F(); if (f) { f.gun.kur = x; K.ciz(); } },
        'ek-sure': x => { const f = F(); if (f) { f.sure = x; K.ciz(); } },
        'ek-talimat': x => { const f = F(); if (f) { f.talimat = x; K.ciz(); } },
        'ek-stok-yaz': v => { const f = F(); if (!f) return; f.stok = v.replace(/\s/g, ''); const ilk = Number(f.stok); if (/^\d+$/.test(f.stok) && !f.kutuAdet) f.kutuAdet = ''; if (/^\d+$/.test(f.stok) && ilk < f.esik && f.esik > 1) f.esik = Math.max(1, Math.min(f.esik, 5)); K.ciz(); },
        'ek-boyut': x => { const f = F(); if (f) { f.stok = x; f.kutuAdet = x; K.ciz(); } },
        'ek-esik': x => { const f = F(); if (f) { f.esik = Math.max(1, Math.min(50, f.esik + Number(x))); K.ciz(); } },
        'ek-skt-yaz': v => { const f = F(); if (!f) return; const once = { var: !!f.skt, gec: !sktGecerli(f) }; f.skt = v; if (once.var !== !!v || once.gec !== !sktGecerli(f)) K.ciz(); },
        'ek-skt-gun': x => { const f = F(); if (f) { f.sktGun = Number(x); K.ciz(); } },
        'ek-kritik': () => { const f = F(); if (f) { f.kritik = !f.kritik; K.ciz(); } },
        'ek-simdi-degil': () => { const f = F(); if (!f) return; f.stok = ''; f.kutuAdet = ''; f.skt = ''; if (f.ozetten) { f.adim = 6; f.ozetten = false; } else f.adim = 6; K.ciz(); ustuneKaydir(); },
        'ek-duz-kaydet': () => { K.sheetKapat(true); const f = F(); if (f) kaydet(f); },
        'ek-duz-cik': () => { K.sheetKapat(true); const f = F(); if (f) { f.cik = true; K.geri(); } },
        'ek-tamam': () => { const f = F(); if (f) f.cik = true; K.geri(); },
        'ek-yeni': () => { const t = K.tepe(); t.p.f = null; K.ciz(); ustuneKaydir(); },
        'ek-haber': () => haberAc(),
        'ek-haber-sec': x => { const f = F(); if (!f || !f.kaydedildi) return; const s = f.kaydedildi.secim; f.kaydedildi.secim = s.includes(x) ? s.filter(y => y !== x) : [...s, x]; K.sheetCiz(); },
        'ek-haber-ver': () => {
            const f = F(); if (!f || !f.kaydedildi) return; const b = f.kaydedildi;
            const adlar = b.secim.map(id => (K.s.bakicilar.find(y => y.id === id) || {}).ad).filter(Boolean);
            for (const ad of adlar) K.olay('bakici', `${ad} bilgilendirildi`, `${b.ad} ilacının eklendiğini gördü.`);
            b.haber = [...new Set([...b.haber, ...adlar])]; b.secim = [];
            K.yenile(); K.sheetKapat(true); K.snack(`${adlar.join(', ')} bilgilendirildi.`);
        },
    });
    function saatEkle(f, s) { if (f.saatler.includes(s)) { K.snack(`${s} saati zaten var.`); return; } f.saatler = siraliSaat([...f.saatler, s]); f.saatOneri = false; K.ciz(); }
    function haberAc() {
        const f = F(); if (!f || !f.kaydedildi) return;
        const liste = K.s.bakicilar.map(b => [b.id, b.ad, b.yakinlik]);
        K.sheet({
            baslik: 'Kime haber verilsin?', dikey: true,
            icerik: () => `${liste.length ? P.secenekler(liste, f.kaydedildi.secim, 'ek-haber-sec', { coklu: true }) : bilgiSerit('Henüz yakın eklemediniz. Mesajla haber verebilirsiniz.')}<div style="height:12px"></div>${P.grup([P.satir({ ikon: 'mesaj', ad: 'Mesajla gönder', alt: 'WhatsApp ya da mesaj uygulamasıyla', e: 'ek-mesaj' })])}`,
            alt: () => `${liste.length ? P.dugme(f.kaydedildi.secim.length ? `Haber ver (${f.kaydedildi.secim.length})` : 'Haber ver', { e: 'ek-haber-ver', kapali: !f.kaydedildi.secim.length }) : ''}${P.dugme('Kapat', { tur: liste.length ? 'ikincil' : 'ana', e: 'sheet-kapat' })}`,
        });
    }
    K.eylem('ek-mesaj', () => disAc('WhatsApp'));

    /* ---------- Cümleyle ekleme ---------- */
    /* Çözücü metni K.kat ile katlar (küçük harf, aksansız) ve ASCII harflerle çalışır. Sözcük sınırı açıkça [a-z0-9.] ile denetlenir:
       "\b" Türkçe harfleri sözcük saymaz (öğle, şurup, şase). Ondalık ayırıcı korunur (2,5 ve 2.5). Güvenle okunamayan değer boş bırakılır,
       nedeni r.notlar içine yazılır: hiçbir güç, adet, sıklık ya da saat sessizce uydurulmaz. */
    const SAYI = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10 };
    const NUM = `\\d+(?:\\.\\d+)?|${Object.keys(SAYI).join('|')}`;
    const sayi = s => (SAYI[s] != null ? SAYI[s] : Number(s));
    const SOL = '(?<![a-z0-9.])', SAG = '(?![a-z0-9])';
    const BIRIM_SOZ = 'tablet|kapsul|damla|olcek|sase|puf|adet|tane|flaster|fitil|ampul|doz';
    const BIRIM_BAS = new RegExp(`^(?:${BIRIM_SOZ})`);
    const GUC_BIRIM = { mg: 'mg', mcg: 'mcg', ug: 'mcg', 'µg': 'mcg', 'μg': 'mcg', ml: 'ml', g: 'g', gr: 'g', iu: 'IU', miligram: 'mg', mikrogram: 'mcg', mililitre: 'ml' };
    const GUC_BIRIM_RE = 'miligram|mikrogram|mililitre|mcg|mg|ug|µg|μg|ml|gr|g|iu';
    const GUN_ADLARI = { pazartesi: 1, sali: 2, carsamba: 3, persembe: 4, cuma: 5, cumartesi: 6, pazar: 0 };
    const DUR = new Set(('gunde gunluk kez defa kere sabah aksam ogle oglen oglenleyin gece tok ac karnina karnima yemekten yemekle yemek yemekte yemegi yemeklerden once oncesi sonra sonrasi birlikte yatmadan yatarken her saatte saat gun gunleri gunu gunler hafta haftada haftalik ay ayda aylik kur ' +
        'tablet kapsul damla surup sase puf olcek mg mcg ml gr iu ve ile bir iki uc dort bes alti yedi sekiz dokuz on bucuk yarim ceyrek icin lazim gerekiyor tane adet kullaniyorum aliyorum alacagim aliyor alirim almam almak istiyorum ekle ekleyin yeni ilac ilaci ilaclar agri kesici sirasinda boyunca ' +
        'pazartesi sali carsamba persembe cuma cumartesi pazar sonu ici asiri sabahlari aksamlari geceleri hergun doz dozu bugun yarin simdi sadece yalnizca tek cift bana benim ben bu su ama veya gibi kadar sonra bile hemen').split(' '));
    const FIIL = /(yorum|yorsun|acagim|ecegim|ayim|eyim|lazim|gerek|istiyor|miyim|muyum)/;
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const katla = metin => ` ${K.kat(String(metin).replace(/½/g, ' 0.5 ').replace(/¼/g, ' 0.25 ').replace(/¾/g, ' 0.75 ')).replace(/(\d)[.,](?=\d)/g, '$1\u0001').replace(/[.,;!?()"'’`+\-–—]/g, ' ').replace(/\u0001/g, '.').replace(/\s+/g, ' ')} `;
    const sayiMetin = s => String(s).replace('.', ',');

    function cumleCoz(metin) {
        const ham = String(metin || '').trim(), t = katla(ham);
        const r = { ad: '', adBilinen: false, etken: '', guc: '', oneriGuc: '', form: null, adet: null, saatler: [], saatOneri: false, saatOner: true, talimat: null, sure: null, gunde: null, gun: null, renk: null, renk2: null, notlar: [] };
        const not = s => { if (!r.notlar.includes(s)) r.notlar.push(s); };
        if (!ham) return r;

        /* Ad: önce katalog ve kendi listeniz (en uzun ad önce), yoksa ad adayı olmayan sözcükler atlanarak ilk sözcük */
        const adaylar = [...K.KATALOG.map(k => ({ ad: k.ad, etken: k.etken, k })), ...K.s.ilaclar.map(i => ({ ad: i.ad, etken: i.etken }))].map(a => ({ ...a, kk: kat(a.ad) })).filter(a => a.kk.length >= 3).sort((a, b) => b.kk.length - a.kk.length);
        const bul = adaylar.find(a => t.includes(` ${a.kk}`));
        let adK = '';
        if (bul) {
            adK = bul.kk; r.ad = bul.ad; r.adBilinen = true; r.etken = bul.etken || '';
            const k = bul.k || K.KATALOG.find(x => kat(x.ad) === adK);
            if (k) { r.form = k.form; r.renk = k.renk; r.renk2 = k.renk2; r.oneriGuc = k.guc; }
        } else {
            const aday = ham.split(/[\s.,;:!?()"'’/]+/).find(w => { const k = kat(w); return k.length >= 3 && /^[a-z]/.test(k) && !/\d/.test(k) && !DUR.has(k) && !FIIL.test(k); });
            if (aday) { r.ad = baslikYaz(aday); adK = kat(aday); }
        }

        /* Güç: sayı + birim (ondalık korunur). Birim yoksa yalnız listedeki birim biliniyorsa onunla; ayırıcı belirsizse okunmaz. */
        const belirsizAyirac = n => /^[1-9]\d{0,2}\.\d{3}$/.test(n);
        const gm = t.match(new RegExp(`${SOL}(\\d+(?:\\.\\d+)?)\\s*(${GUC_BIRIM_RE})(?:\\s*/\\s*(\\d+(?:\\.\\d+)?)\\s*(ml|gr|g))?${SAG}`));
        if (gm) {
            if (belirsizAyirac(gm[1])) not(`Güç "${gm[1]}" okunamadı: nokta binlik mi ondalık mı belli değil.`);
            else r.guc = `${sayiMetin(gm[1])} ${GUC_BIRIM[gm[2]]}${gm[3] ? `/${sayiMetin(gm[3])} ${GUC_BIRIM[gm[4]]}` : ''}`;
        } else if (adK) {
            const a = t.match(new RegExp(`${esc(adK)}[a-z]*\\s+(\\d+(?:\\.\\d+)?)(?![a-z0-9:/.])(?!\\s*(?:(?:${BIRIM_SOZ}|kez|defa|kere|gun|saat|hafta|ay|dakika|x|bucuk)[a-z]*|(?:${GUC_BIRIM_RE})(?![a-z0-9])))`));
            if (a) {
                const birim = (r.oneriGuc.match(/[a-zµ]+$/) || [])[0];
                if (belirsizAyirac(a[1])) not(`Güç "${a[1]}" okunamadı: nokta binlik mi ondalık mı belli değil.`);
                else if (birim) { r.guc = `${sayiMetin(a[1])} ${birim}`; not(`Güç birimini yazmadınız; listedeki birim (${birim}) kullanıldı. Kutudakiyle karşılaştırın.`); }
                else not(`Güç ${sayiMetin(a[1])} yazdınız ama birim yok (mg mı, mcg mı); güç okunamadı.`);
            }
        }

        /* Biçim */
        const FORM = [['tablet', 'tablet'], ['kapsul', 'kapsul'], ['surup', 'surup'], ['damla', 'damla'], ['igne', 'igne'], ['krem', 'krem'], ['sprey', 'sprey'], ['inhaler', 'inhaler'], ['sase', 'sase'], ['fitil', 'fitil'], ['flaster', 'flaster']];
        const fm = FORM.find(([, s]) => new RegExp(SOL + s).test(t));
        if (fm) r.form = fm[0]; else if (!r.form && new RegExp(`${SOL}puf`).test(t)) r.form = 'inhaler';
        const formSon = r.form || 'tablet';

        /* Adet: yarım, çeyrek, buçuk, 1/2, ondalık ve tam sayı. Aralık dışı ya da biçime uymayan değer okunmaz. */
        const adetDogrula = (v, hamYazi) => {
            if (!Number.isFinite(v) || v <= 0) { not(`"${hamYazi}" adedi okunamadı.`); return null; }
            if (Math.abs(v * 2 - Math.round(v * 2)) > 1e-9) { not(`"${hamYazi}": en küçük adet yarımdır, bu adet seçilemez.`); return null; }
            if (!YARIM_FORM.includes(formSon) && v % 1) { not(`"${hamYazi}": ${FAD[formSon].toLocaleLowerCase('tr')} biçiminde adet tam sayıdır, yarım seçilemez.`); return null; }
            if (v > adetUst(formSon)) { not(`"${hamYazi}": adet çok yüksek görünüyor, seçilmedi.`); return null; }
            return v;
        };
        let n = null, toplam = false;
        const adetler = [];
        const reA = new RegExp(`${SOL}(?:(yarim|ceyrek)|(${NUM})\\s+bucuk|(\\d+)\\s*/\\s*(\\d+)|(${NUM}))\\s*(${BIRIM_SOZ})[a-z]*`, 'g');
        for (const m of t.matchAll(reA)) {
            const v = m[1] ? (m[1] === 'yarim' ? 0.5 : 0.25) : m[2] ? sayi(m[2]) + 0.5 : m[3] ? Number(m[3]) / Number(m[4]) : sayi(m[5]);
            if (/gunde $/.test(t.slice(0, m.index))) { if (v <= 1) { n = 1; adetler.push({ v, ham: m[0].trim() }); } else { toplam = true; not(`"günde ${m[0].trim()}" yazdınız: kaç kez içileceği ve her seferde kaç ${m[6]} olduğu belli değil.`); } continue; }
            adetler.push({ v, ham: m[0].trim() });
        }
        /* "sabah 2 akşam 1": vakitten sonra gelen yalın sayı o vaktin adedidir; farklıysa adet seçilmez */
        for (const m of t.matchAll(new RegExp(`${SOL}(?:sabah|ogle|aksam|gece)[a-z]*\\s+(\\d+(?:\\.\\d+)?)(?![a-z0-9.:])(?!\\s*(?:(?:${GUC_BIRIM_RE}|kez|defa|kere|gun|saat|hafta|ay|dakika|de|da|x)(?![a-z0-9])|${BIRIM_SOZ}))`, 'g'))) adetler.push({ v: Number(m[1]), ham: m[0].trim() });
        const mx = t.match(/(?<![a-z0-9.])(\d)\s*x\s*(\d+(?:\.\d+)?)(?![a-z0-9.])/);
        if (!adetler.length && !toplam && mx) adetler.push({ v: Number(mx[2]), ham: mx[0].trim() });
        const farkli = [...new Set(adetler.map(a => a.v))];
        if (farkli.length > 1) not('Birden fazla adet yazdınız; adet seçilmedi.');
        else if (farkli.length === 1) r.adet = adetDogrula(farkli[0], adetler[0].ham);

        /* Kaç kez */
        const mg = t.match(new RegExp(`${SOL}gunde\\s+(${NUM})${SAG}(?:\\s+([a-z]+))?`));
        if (mg) {
            const v = sayi(mg[1]), u = mg[2] || '';
            if (BIRIM_BAS.test(u)) { /* günde N tablet: yukarıda ele alındı */ } else if (!Number.isInteger(v) || v < 1) not(`Günde ${sayiMetin(mg[1])} kez okunamadı.`); else if (v > 6) not(`Günde ${v} kez desteklenmiyor; sıklık sonra sorulur.`); else n = v;
        }
        if (!n && mx && !mg) { const v = Number(mx[1]); if (v >= 1 && v <= 6) n = v; else not(`"${mx[0].trim()}": günde ${v} kez desteklenmiyor.`); }
        const hs = t.match(new RegExp(`${SOL}her\\s+(${NUM})\\s*saat`));
        if (!n && hs) {
            const h = sayi(hs[1]);
            if (h >= 4 && 24 % h === 0) { n = 24 / h; r.saatOner = false; not(`Her ${h} saatte yazdınız: saatleri kendiniz seçersiniz.`); } else not(`Her ${sayiMetin(hs[1])} saatte: sıklık anlaşılamadı, sonra sorulur.`);
        }

        /* Vakitler */
        const donemRe = { sabah: new RegExp(`${SOL}sabah`), ogle: new RegExp(`${SOL}ogle`), aksam: new RegExp(`${SOL}aksam`), gece: new RegExp(`${SOL}(?:gece|yatmadan|yatarken)`) };
        const donem = ['sabah', 'ogle', 'aksam', 'gece'].filter(x => donemRe[x].test(t));
        if (donem.length && n && donem.length !== n) not(`Günde ${n} kez ve ${donem.length} vakit yazdınız; sıklık ve saatler sonra sorulur.`);
        else if (donem.length) { r.saatler = donem.map(onerilen); r.saatOneri = true; r.gunde = donem.length; }
        else if (n && r.saatOner) { r.saatler = dagit(n); r.saatOneri = true; r.gunde = n; }
        else if (n) r.gunde = n;

        /* Nasıl alınır */
        if (/(?<![a-z0-9])(?:yatmadan|yatarken)/.test(t)) r.talimat = 'before_sleep';
        else if (new RegExp(`${SOL}ac\\s+karn`).test(t)) r.talimat = 'empty_stomach';
        else if (new RegExp(`${SOL}tok${SAG}`).test(t) || /yemek(?:ten|lerden)(?: hemen)? sonra|yemek sonras/.test(t)) r.talimat = 'after_meal';
        else if (/yemek(?:ten|lerden)(?: hemen)? once|yemek oncesi/.test(t)) r.talimat = 'before_meal';
        else if (new RegExp(`${SOL}yemek(?:le|lerle)${SAG}|yemek sirasinda|yemek ile`).test(t)) r.talimat = 'with_meal';

        /* Günler: kür, gün adları, hafta sonu/içi, gün aşırı, haftada bir */
        const kur = t.match(/(\d+)\s*gun al\s*(\d+)\s*gun ara/);
        const gunler = [];
        for (const m of t.matchAll(new RegExp(`${SOL}(pazartesi|sali|carsamba|persembe|cumartesi|cuma|pazar)`, 'g'))) if (!gunler.includes(GUN_ADLARI[m[1]])) gunler.push(GUN_ADLARI[m[1]]);
        const aralik = t.match(new RegExp(`${SOL}(?:(gun asiri)|(${NUM})\\s*gunde\\s+bir)`));
        const hafta = t.match(new RegExp(`${SOL}haftada\\s+(${NUM})${SAG}`));
        if (kur) r.gun = { tur: 'kur', kur: `${kur[1]}-${kur[2]}` };
        else if (gunler.length) r.gun = { tur: 'gunler', gunler };
        else if (/hafta sonu/.test(t)) r.gun = { tur: 'gunler', gunler: [6, 0] };
        else if (/hafta ici/.test(t)) r.gun = { tur: 'gunler', gunler: [1, 2, 3, 4, 5] };
        else if (aralik) { const a = aralik[1] ? 2 : sayi(aralik[2]); if (ARALIKLAR.includes(a)) r.gun = { tur: 'aralik', aralik: a }; else not(`${a} günde bir desteklenmiyor; günleri sonra seçersiniz.`); }
        else if (hafta) { if (sayi(hafta[1]) === 1) r.gun = { tur: 'aralik', aralik: 7 }; else not('Haftada birden fazla yazdınız ama hangi günler olduğu belli değil; günleri sonra seçersiniz.'); }
        else if (new RegExp(`${SOL}ayda${SAG}`).test(t)) not('Aylık düzen desteklenmiyor; günleri sonra seçersiniz.');
        else if (new RegExp(`${SOL}(?:her gun|hergun|gunluk)${SAG}`).test(t)) r.gun = { tur: 'hergun' };

        /* Süre: gün, hafta, ay. "haftada bir gün" gibi sıklık sözlerindeki sayı süre değildir. */
        if (!kur) {
            const sm = t.match(new RegExp(`${SOL}(${NUM})\\s*(gun|hafta|ay)(?:luk)?${SAG}`));
            if (sm && !/(?:haftada|ayda|gunde) $/.test(t.slice(0, sm.index)) && !/^ asiri/.test(t.slice(sm.index + sm[0].length))) {
                const v = sayi(sm[1]) * ({ gun: 1, hafta: 7, ay: 30 })[sm[2]];
                if (Number.isInteger(v) && v >= 1 && v <= 365) r.sure = v; else not(`Süre "${sm[0].trim()}" okunamadı.`);
            }
        }
        return r;
    }
    K.cumleCoz = cumleCoz;
    const C = { metin: '', sonra: null };
    K.sifirlaninca = (K.sifirlaninca || []).concat(() => { C.metin = ''; C.sonra = null; });
    const ORNEKLER = ['Günde 2 kez tok karnına Parol 500', 'Sabah akşam yemekten sonra Aspirin 100', 'Günde bir defa aç karnına Nexium 40 mg', 'Augmentin 1000 mg kapsül günde 2 defa 10 gün', 'Metotreksat 2,5 mg haftada bir'];
    const YOK_YAZI = 'Okunamadı, sonra sorulur';
    function anlaHtml() {
        if (!C.metin.trim()) return `<p class="ek-ipucu" style="padding:0 20px">Yazdıkça anladığım bilgiler burada görünür.</p>`;
        const r = cumleCoz(C.metin), kv = (e, d) => `<div class="ek-kv"><span>${e}</span><b class="${d ? '' : 'yok'}">${d ? kac(d) : YOK_YAZI}</b></div>`;
        const formSon = r.form || 'tablet';
        const gunTxt = r.gun ? gunYaz({ gun: { gunler: [], aralik: 2, kur: '21-7', ...r.gun } }) : 'her gün (yazmadınız)';
        const satirlar = r.ad ? kv('Güç', r.guc) + kv('Adet', r.adet != null ? adetYazi(r.adet, formSon) : '') + kv('Biçim', r.form ? FAD[r.form] : '') + kv('Kaç kez', r.gunde ? `Günde ${r.gunde} kez` : '') + kv('Saatler', r.saatler.length ? `${saatYazi(siraliSaat(r.saatler))}${r.saatOneri ? ' (gün düzeninizden önerilen)' : ''}` : '') + kv('Günler', buyukIlk(gunTxt)) + kv('Nasıl', r.talimat ? K.TALIMAT[r.talimat] : '') + kv('Süre', r.sure ? `${r.sure} gün` : 'Süresiz (yazmadınız)') : '';
        const notlar = [...r.notlar, ...(r.ad && !r.adBilinen ? ['Bu ad listede yok. Kutudaki adla karşılaştırın.'] : [])];
        return `${P.bolum('Anladığım')}<div class="grup">${kv('İlaç', r.ad)}${satirlar}</div>${notlar.map(x => `<p class="ek-ipucu ek-not">${kac(x)}</p>`).join('')}${r.ad ? '' : '<p class="ek-ipucu ek-not" style="color:var(--tehlike)">İlaç adını anlayamadım. Adı cümlede yazın.</p>'}`;
    }
    function cumleAc(sonra) {
        C.metin = '';
        K.sheet({
            baslik: 'Cümleyle ekle',
            icerik: () => `<p>İlacınızı, saatini ve nasıl alacağınızı bir cümleyle yazın.</p><div class="ic">${P.alan('Cümleniz', 'ek-cumle-gir', C.metin, { g: 'ek-cumle-yaz', cok: true, yer: 'Örneğin sabah akşam tok karnına Parol' })}</div><div id="ek-anla">${anlaHtml()}</div>${P.bolum('Ya da örnek seçin')}<div class="ic">${ORNEKLER.map((o, i) => `<button class="ek-ornek" data-e="ek-cumle-ornek" data-x="${i}">${kac(o)}</button>`).join('')}</div>`,
            alt: () => `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Forma aktar', { e: 'ek-cumle-tamam', kapali: !cumleCoz(C.metin).ad })}`,
        });
        C.sonra = sonra;
    }
    K.eylem({
        'ek-cumle-yaz': v => { C.metin = v; const e = document.getElementById('ek-anla'); if (e) e.innerHTML = anlaHtml(); const d = document.querySelector('[data-e="ek-cumle-tamam"]'); if (d) d.disabled = !cumleCoz(v).ad; },
        'ek-cumle-ornek': x => { C.metin = ORNEKLER[Number(x)]; K.sheetCiz(); },
        'ek-cumle-tamam': () => { const r = cumleCoz(C.metin); if (!r.ad) return; K.sheetKapat(true); const s = C.sonra; if (s) s({ ...r, kaynak: 'cumle' }); },
    });


    /* ---------- Gösterge parçaları: kamera ekranları ---------- */
    const KOD = i => `86990000${String(1000 + i * 37).padStart(5, '0')}`;
    const GUVEN = [95, 95, 90, 95, 90, 95, 95, 90, 95, 60, 60];
    const KOD_BUL = kod => K.KATALOG.findIndex((_, i) => KOD(i) === kod);
    const barkodCizgileri = (() => { let x = 196, h = ''; [2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2].forEach((w, i) => { if (i % 2 === 0) h += `<rect x="${x}" y="268" width="${w * 2.4}" height="38" fill="#1b2422"/>`; x += w * 2.4; }); return h; })();
    const SAHNE_BARKOD = `<svg class="zemin" viewBox="0 0 380 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="380" height="520" style="fill:var(--kutu-goz)"/><rect y="350" width="380" height="170" style="fill:var(--kutu-kapak)" opacity=".5"/><g transform="rotate(-4 190 250)"><rect x="52" y="150" width="276" height="176" rx="10" fill="#f4f1ea"/><rect x="52" y="150" width="276" height="42" rx="10" fill="#c9c3b5"/><rect x="72" y="208" width="120" height="10" rx="5" fill="#c9c3b5"/><rect x="72" y="230" width="86" height="10" rx="5" fill="#c9c3b5"/>${barkodCizgileri}</g></svg>`;
    const SAHNE_KUTULAR = `<svg class="zemin" viewBox="0 0 380 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="380" height="520" style="fill:var(--kutu-goz)"/><rect y="360" width="380" height="160" style="fill:var(--kutu-kapak)" opacity=".5"/><g transform="translate(190 250) scale(.82) translate(-190 -250)"><g transform="rotate(-5 90 250)"><rect x="34" y="170" width="104" height="150" rx="8" fill="#f4f1ea"/><rect x="34" y="170" width="104" height="30" rx="8" fill="#c9c3b5"/><rect x="46" y="214" width="62" height="8" rx="4" fill="#c9c3b5"/></g><g transform="rotate(3 190 250)"><rect x="140" y="140" width="104" height="178" rx="8" fill="#b48ad8"/><rect x="140" y="140" width="104" height="32" rx="8" fill="#f2d26b"/><rect x="154" y="190" width="60" height="8" rx="4" fill="#f4f1ea"/></g><g transform="rotate(-2 290 250)"><rect x="246" y="184" width="100" height="136" rx="8" fill="#f3a6b4"/><rect x="246" y="184" width="100" height="28" rx="8" fill="#cc6a7e"/><rect x="258" y="228" width="58" height="8" rx="4" fill="#fff"/></g></g></svg>`;
    const baslikKamera = (baslik, alt, sag = '') => `<div class="bugun-kutu kutu-zemin"><div class="baslik"><button class="ikon-dugme" data-e="geri" aria-label="Kapat">${P.ikon('kapat')}</button><div class="orta"><h1>${baslik}</h1><p>${alt}</p></div>${sag}</div></div>`;
    const flasDugme = (acik, e) => `<button class="ikon-dugme" data-e="${e}" aria-pressed="${!!acik}" aria-label="Flaş ${acik ? 'açık' : 'kapalı'}" style="${acik ? 'background:#fff;color:var(--kutu)' : ''}">${P.ikon('flas')}</button>`;
    const pane = (ikon, baslik, metin, dugmeler) => `<div class="ek-pane"><span class="daire">${P.ikon(ikon, 38)}</span><h2>${kac(baslik)}</h2><p>${kac(metin)}</p>${dugmeler}</div>`;
    const dAna = (y, e, x = '') => `<button class="aldim" data-e="${e}" ${x ? `data-x="${x}"` : ''}>${kac(y)}</button>`;
    const dIkinci = (y, e, x = '') => `<button class="kutu-dugme" data-e="${e}" ${x ? `data-x="${x}"` : ''}>${kac(y)}</button>`;

    /* Ortak: dolduruculara aktarma. Altta açık bir 'ekle' varsa onu doldurur, yoksa yeni açar. */
    function aktar(v, adim = 2) {
        const y = K.yigin, alt = y[y.length - 2];
        v = { ...v, adim };
        if (alt && alt.ad === 'ekle' && alt.p && alt.p.f && !alt.p.f.duzenle && !alt.p.f.kaydedildi) {
            const f = alt.p.f; doldur(f, v); f.adim = adim; f.ozetten = false; K.sheetKapat(true); K.geri();
        } else K.degistir('ekle', { doldur: v, adim });
    }

    /* ---------- Barkod ---------- */
    const bkSonraki = () => (!K.s.ayar.yz ? 'yz' : (hak() <= 0 && !K.s.premium) ? 'hak' : 'tara');
    const bk = p => p.b || (p.b = { durum: !K.s.izin.kamera ? 'sor' : bkSonraki(), flas: false, adim: 0, sonuc: null, kod: '', sayac: 0, z: null });
    function bkKur(p) { const B = bk(p); clearTimeout(B.z); if (B.durum === 'tara') B.z = setTimeout(() => { if (K.tepe().p === p && B.durum === 'tara' && !K._sheet) bkOku(p); }, 3600); }
    function bkOku(p, kod) {
        const B = bk(p); clearTimeout(B.z); K.titret(20); K.sheetKapat(true);
        if (!K.s.ayar.yz) { B.durum = 'yz'; K.ciz(); return; } /* numara yapay zekâ hizmetine gider: izin yoksa aranmaz */
        if (!kod) { const bos = K.KATALOG.map((k, i) => i).filter(i => !K.s.ilaclar.some(x => kat(x.ad) === kat(K.KATALOG[i].ad))); const liste = bos.length ? bos : K.KATALOG.map((k, i) => i); kod = KOD(liste[B.sayac++ % liste.length]); }
        B.kod = kod; B.durum = 'ariyor'; B.adim = 0; K.ciz();
        const ad = (s, ms, fn) => { B.z = setTimeout(() => { if (K.tepe().p !== p || B.durum !== 'ariyor') return; fn(); }, ms); };
        if (K.s.cevrimdisi) { ad(0, 900, () => { B.durum = 'hata'; K.ciz(); }); return; }
        ad(0, 650, () => { B.adim = 1; K.ciz(); ad(0, 750, () => { B.adim = 2; K.ciz(); ad(0, 700, () => bkSonuc(p)); }); });
    }
    function bkSonuc(p) {
        const B = bk(p), i = KOD_BUL(B.kod);
        if (i < 0) { B.durum = 'yok'; K.ciz(); return; }
        const k = K.KATALOG[i];
        B.sonuc = { ...k, uretici: 'Örnek kayıt', barkod: B.kod, guven: GUVEN[i] }; B.durum = 'bulundu'; B.islendi = false; K.ciz();
        const s = B.sonuc, dusuk = s.guven < 70, kv = (e, d) => `<div class="ek-kv"><span>${e}</span><b class="${d ? '' : 'yok'}">${d ? kac(d) : 'Yok'}</b></div>`;
        K.sheet({
            baslik: 'İlaç bulundu', dikey: true,
            icerik: `<div class="ic" style="padding-bottom:12px"><span class="etiket ${dusuk ? 'gecikti' : 'alindi'}">${P.ikon(dusuk ? 'uyari' : 'tik', 16)}${s.guven >= 90 && K.KATALOG.indexOf(k) % 2 === 0 ? 'Doğrulanmış kaynak' : s.guven >= 70 ? 'TİTCK resmi liste' : 'Düşük güven'} %${s.guven}</span></div>${dusuk ? P.serit('uyari', 'Güven düşük. Bilgileri kutudakiyle karşılaştırın.') : ''}<div class="grup">${kv('İlaç adı', s.ad)}${kv('Etken madde', s.etken)}${kv('Güç', s.guc)}${kv('Biçim', FAD[s.form])}${kv('Üretici', s.uretici)}${kv('Barkod', s.barkod)}</div>`,
            alt: `${P.dugme('Doğru, ekle', { tur: dusuk ? 'ikincil' : 'ana', e: 'ek-bk-ekle' })}${P.dugme('Bilgileri düzenle', { tur: dusuk ? 'ana' : 'ikincil', e: 'ek-bk-duzenle' })}${P.dugme('Yeniden tara', { tur: 'metin', e: 'ek-bk-tekrar' })}`,
            kapandi: () => { if (!B.islendi && B.durum === 'bulundu') { B.durum = 'tara'; if (K.tepe().p === p) { K.ciz(); bkKur(p); } } },
        });
    }
    const bkTop = () => { const t = K.tepe(); return t.ad === 'barkod' ? t.p : null; };
    function bkKullan(adim) {
        const p = bkTop(); if (!p) return; const B = bk(p), s = B.sonuc; B.islendi = true;
        const var_ = K.s.ilaclar.find(i => kat(i.ad) === kat(s.ad));
        /* Ücretsiz tarama hakkı burada değil, ilaç gerçekten kaydedilince düşer (ekleIlac) */
        const devam = () => aktar({ ad: s.ad, etken: s.etken, guc: s.guven >= 70 ? s.guc : '', oneriGuc: s.guven >= 70 ? '' : s.guc, form: s.form, renk: s.renk, renk2: s.renk2, barkod: s.barkod, adet: null, hakDus: true }, adim);
        if (!var_) { devam(); return; }
        B.devam = devam;
        K.sheet({
            baslik: 'Bu ilaç zaten listenizde', dikey: true,
            icerik: `<p>${kac(var_.ad)} kayıtlı${var_.aktif ? '' : ' ve duraklatılmış'}. Aynı ilacı ikinci kez eklerseniz iki ayrı alarm çalar.</p>`,
            alt: `${P.dugme('Mevcut ilaca git', { e: 'ek-bk-mevcut', x: var_.id })}${P.dugme('Yine de ekle', { tur: 'ikincil', e: 'ek-bk-yine' })}${P.dugme('Vazgeç', { tur: 'metin', e: 'ek-bk-vazgec' })}`,
            kapandi: () => { if (B.devam) { B.devam = null; B.durum = 'tara'; B.islendi = false; if (K.tepe().p === p) { K.ciz(); bkKur(p); } } },
        });
    }
    K.ekran('barkod', {
        ciz(p) {
            const B = bk(p), d = B.durum;
            if (d === 'sor') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'TİTCK ilaç listesi')}${pane('kamera', 'Kamera izni gerekli', 'Barkodu okumak için kameranız açılır. Görüntü kaydedilmez ve telefondan çıkmaz. Yalnız okunan numara aranır.', `${dAna('İzin ver', 'ek-bk-izin')}${dIkinci('Şimdi değil', 'ek-bk-red')}`)}</div>`;
            if (d === 'red') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'Kamera kapalı')}${pane('kamera', 'Kamera kapalı', 'İzin vermeden barkod okutulamaz. Barkodu elle yazabilir, izni sonra Ayarlar’dan açabilirsiniz.', `${dAna('Barkodu elle yaz', 'ek-bk-elle')}${dIkinci('Yine de izin ver', 'ek-bk-izin')}${dIkinci('İlacı adıyla ekle', 'ek-bk-adla')}`)}</div>`;
            if (d === 'yz') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'Yapay zekâ izni')}${pane('kalkan', 'Yapay zekâ ile arama', 'Okunan barkod numarası, ilacı aramak için uygulamanın sunucusu üzerinden yapay zekâ hizmetine gönderilir. İzin vermezseniz hiçbir şey gönderilmez. İzni Ayarlar’dan değiştirebilirsiniz.', `${dAna('İzin ver', 'ek-bk-yz')}${dIkinci('Şimdi değil', 'ek-bk-yzred')}`)}</div>`;
            if (d === 'yzred') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'Yapay zekâ kapalı')}${pane('kalkan', 'Yapay zekâ kapalı', 'Barkod araması izin olmadan çalışmaz. İlacı adıyla ekleyebilirsiniz.', `${dAna('İlacı adıyla ekle', 'ek-bk-adla')}${dIkinci('Yine de izin ver', 'ek-bk-yz')}`)}</div>`;
            if (d === 'hak') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'Ücretsiz plan')}${pane('barkod', 'Ücretsiz tarama hakkınız bitti', 'Ücretsiz planda 5 barkod taranır. Premium ile sınırsız tarama yapabilir ya da ilacı adıyla ekleyebilirsiniz.', `${dAna('Premium’u incele', 'git', 'premium')}${dIkinci('İlacı adıyla ekle', 'ek-bk-adla')}`)}</div>`;
            if (d === 'yok') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'Sonuç yok')}${pane('arama', 'Barkod bulunamadı', `Barkod ${B.kod}. Bu ilaç kayıtlarda yok. Adını yazarak ekleyebilirsiniz.`, `${dAna('İlacı elle ekle', 'ek-bk-adla')}${dIkinci('Yeniden tara', 'ek-bk-tekrar')}`)}</div>`;
            if (d === 'hata') return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'Arama yapılamadı')}${pane('bulutkapali', 'Arama yapılamadı', 'İnternet bağlantınız yok. Barkod internetten aranır. Bağlanınca tekrar deneyin ya da ilacı elle ekleyin.', `${dAna('Yeniden dene', 'ek-bk-yeniden')}${dIkinci('İlacı elle ekle', 'ek-bk-adla')}`)}</div>`;
            const ariyor = d === 'ariyor', bulundu = d === 'bulundu';
            const yazi = ariyor ? `<div class="ek-adimlar" role="status">${[['Kayıtlar', 1], ['TİTCK listesi', 2]].map(([a, n]) => `<div><i class="ek-hd ${B.adim >= n ? 'd' : ''}"></i>${a}${B.adim === n - 1 ? ' aranıyor' : B.adim >= n ? ' arandı' : ''}</div>`).join('')}</div>` : bulundu ? '<b>Barkod okundu</b>' : '<b>Barkodu çerçeveye hizalayın</b><span>Çerçeveye dokunarak da okutabilirsiniz.</span>';
            const hakYazi = K.s.premium ? '<span>Sınırsız tarama</span>' : `<span>Kalan ücretsiz tarama</span><span style="display:flex;gap:5px" aria-label="${hak()} / 5">${[0, 1, 2, 3, 4].map(i => `<i class="ek-hd ${i < hak() ? 'd' : ''}"></i>`).join('')}</span>`;
            return `<div class="ek-kamera">${baslikKamera('Barkod tarayıcı', 'TİTCK ilaç listesi', flasDugme(B.flas, 'ek-bk-flas'))}<div class="ek-sahne ${B.flas ? 'flas' : ''}">${SAHNE_BARKOD}<button class="ek-cerceve ${ariyor || bulundu ? 'dolu' : ''}" data-e="ek-bk-oku" aria-label="Barkodu şimdi oku" ${ariyor || bulundu ? 'disabled' : ''}><i></i><i></i><i></i><i></i>${d === 'tara' ? '<span class="ek-cizgi"></span>' : ''}</button><div class="ek-yazi">${yazi}</div></div><div class="ek-alt"><div class="ek-hak">${hakYazi}</div>${dIkinci('Barkodu elle yaz', 'ek-bk-elle').replace('<button', '<button style="display:flex"').replace('>Barkodu', `>${P.ikon('kalem', 20)}Barkodu`)}</div></div>`;
        },
        acildi(el, p, ilk) { if (ilk) bkKur(p); },
        kapandi(p) { if (p.b) { clearTimeout(p.b.z); } },
        geri(p) { const B = bk(p); if (B.durum === 'ariyor') { clearTimeout(B.z); B.durum = 'tara'; K.ciz(); bkKur(p); return false; } },
    });
    K.eylem({
        'ek-bk-izin': () => { const p = bkTop(); if (!p) return; K.s.izin.kamera = true; const B = bk(p); B.durum = bkSonraki(); K.yenile(); bkKur(p); },
        'ek-bk-yz': () => { const p = bkTop(); if (!p) return; K.s.ayar.yz = true; K.s.ayar.yzTarih = K.bugun(); const B = bk(p); B.durum = K.s.izin.kamera ? bkSonraki() : 'sor'; K.yenile(); bkKur(p); },
        'ek-bk-yzred': () => { const p = bkTop(); if (p) { bk(p).durum = 'yzred'; K.ciz(); } },
        'ek-bk-red': () => { const p = bkTop(); if (p) { bk(p).durum = 'red'; K.ciz(); } },
        'ek-bk-flas': () => { const p = bkTop(); if (p) { bk(p).flas = !bk(p).flas; K.ciz(); } },
        'ek-bk-oku': () => { const p = bkTop(); if (p && bk(p).durum === 'tara') bkOku(p); },
        'ek-bk-tekrar': () => { const p = bkTop(); if (!p) return; const B = bk(p); B.islendi = true; K.sheetKapat(true); B.durum = bkSonraki(); K.ciz(); bkKur(p); },
        'ek-bk-yeniden': () => { const p = bkTop(); if (p) bkOku(p, bk(p).kod || undefined); },
        'ek-bk-ekle': () => bkKullan(2),
        'ek-bk-duzenle': () => bkKullan(1),
        'ek-bk-yine': () => { const p = bkTop(); if (!p) return; const B = bk(p), d = B.devam; B.devam = null; K.sheetKapat(true); if (d) d(); },
        'ek-bk-mevcut': x => { const p = bkTop(); if (p) { bk(p).devam = null; } K.git('ilac', { id: x }); },
        'ek-bk-vazgec': () => K.sheetKapat(),
        'ek-bk-adla': () => { const p = bkTop(); aktar({ barkod: p ? bk(p).kod : '' }, 1); },
        'ek-bk-elle': () => {
            const p = bkTop(); if (!p) return; const B = bk(p); clearTimeout(B.z);
            K.sheet({
                baslik: 'Barkodu elle yazın',
                icerik: () => `<p>Kutunun arkasında, çizgilerin altında yazan numarayı girin.</p><div class="ic">${P.alan('Barkod numarası', 'ek-bk-no', B.elle || '', { kip: 'numeric', enCok: 14, g: 'ek-bk-no-yaz', enter: 'ek-bk-ara', yer: '13 haneli numara' })}</div><div class="ic">${P.dugme('Örnek numarayı doldur', { tur: 'metin', e: 'ek-bk-ornek', sinif: 'tam' })}</div>`,
                alt: () => `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Ara', { e: 'ek-bk-ara', kapali: !/^\d{8,14}$/.test(B.elle || '') })}`,
                kapandi: () => { if (K.tepe().p === p && B.durum === 'tara') bkKur(p); },
            });
        },
        'ek-bk-no-yaz': v => { const p = bkTop(); if (!p) return; const B = bk(p); B.elle = v.replace(/\D/g, ''); const d = document.querySelector('[data-e="ek-bk-ara"]'); if (d) d.disabled = !/^\d{8,14}$/.test(B.elle); },
        'ek-bk-ornek': () => { const p = bkTop(); if (!p) return; const B = bk(p); const bos = K.KATALOG.findIndex(k => !K.s.ilaclar.some(x => kat(x.ad) === kat(k.ad))); B.elle = KOD(Math.max(0, bos)); K.sheetCiz(); },
        'ek-bk-ara': () => { const p = bkTop(); if (!p) return; const B = bk(p); if (!/^\d{8,14}$/.test(B.elle || '')) return; const kod = B.elle; B.elle = ''; B.islendi = true; bkOku(p, kod); },
    });

    /* ---------- Ortak liste: kutudan ya da reçeteden okunan ilaçlar ---------- */
    /* Okunamayan ya da belirsiz bilgi sessizce doldurulmaz: eksik sayılır ve kullanıcı seçmeden ilaç eklenmez */
    const eksikler = it => { const e = []; if (!it.ad.trim()) e.push('ad'); if (it.adet == null) e.push('adet'); if (it.gunde == null) e.push('gunde'); if (!it.talimat) e.push('talimat'); if (it.gucOkunmadi && !it.guc) e.push('guc'); if (it.inceleme && !it.onayli) e.push('doz'); if (it.adetKontrol && !it.adetOnayli) e.push('adetk'); return e; };
    const EKSIK_AD = { ad: 'ilaç adı', adet: 'adet', gunde: 'günde kaç kez', talimat: 'nasıl alınacağı', guc: 'güç' };
    const eksikYazi = (it, ek) => { const oku = ek.filter(x => EKSIK_AD[x]), kont = [ek.includes('adetk') ? `adedi kontrol edin (${adetYazi(it.adet, it.form).toLocaleLowerCase('tr')})` : '', ek.includes('doz') ? 'dozu kontrol edin' : ''].filter(Boolean); return [oku.length ? `Okunamadı: ${oku.map(x => EKSIK_AD[x]).join(', ')}` : '', ...kont.map(buyukIlk)].filter(Boolean).join('. '); };
    const zatenVar = it => K.s.ilaclar.find(i => kat(i.ad) === kat(it.ad));
    const itemAlt = it => [it.guc, it.adet != null ? adetYazi(it.adet, it.form) : FAD[it.form].toLocaleLowerCase('tr'), it.gunde ? `günde ${it.gunde} kez` : '', it.saatler.length ? `${saatYazi(it.saatler)}${it.saatOneri ? ' (önerilen)' : ''}` : '', it.talimat && it.talimat !== 'any_time' ? K.TALIMAT[it.talimat].toLocaleLowerCase('tr') : ''].filter(Boolean).join(', ');
    function itemKur(o) {
        const it = { ad: '', etken: '', guc: '', form: 'tablet', renk: '#ffffff', renk2: '#c7d0d6', adet: null, gunde: null, saatler: [], saatOneri: false, talimat: null, secili: false, gucOkunmadi: false, inceleme: false, onayli: false, adetKontrol: false, adetOnayli: false, ...o };
        /* Saat yalnız gün düzeninizden önerilir ve listede "önerilen" diye yazılır; yatmadan alınan günde 1 doz gece vaktine düşer */
        if (it.gunde && !it.saatler.length) { it.saatler = it.talimat === 'before_sleep' && it.gunde === 1 ? [onerilen('gece')] : dagit(it.gunde); it.saatOneri = true; }
        return it;
    }
    function listeEtkilesim(items) {
        const sec = items.filter(it => it.secili && !eksikler(it).length), mevcut = K.s.ilaclar.filter(i => i.aktif), cikti = [];
        const etkenler = [...new Set([...mevcut.map(i => kucuk(i.etken)), ...sec.map(i => kucuk(i.etken))].filter(Boolean))];
        for (const r of K.etkilesimBul(etkenler)) { const ilgili = sec.some(i => kucuk(i.etken) === r.a || kucuk(i.etken) === r.b); if (!ilgili) continue; const adi = e => (sec.find(i => kucuk(i.etken) === e) || mevcut.find(i => kucuk(i.etken) === e) || { ad: e }).ad; cikti.push({ ...r, adA: adi(r.a), adB: adi(r.b) }); }
        return cikti;
    }
    function listeHtml(items) {
        const sec = items.filter(it => it.secili && !eksikler(it).length), eksik = items.filter(it => eksikler(it).length), et = listeEtkilesim(items);
        const satirlar = items.map((it, i) => {
            const ek = eksikler(it), secili = it.secili && !ek.length, z = zatenVar(it);
            const alt = `${ek.length ? `<span class="ek-eksik" style="display:block">${kac(eksikYazi(it, ek))}</span>` : ''}${kac(itemAlt(it))}`;
            const etiket = !ek.length && z ? `<span class="etiket" style="margin-top:4px">${P.ikon('bilgi', 14)}Zaten kayıtlı</span>` : '';
            return `<div class="ek-sat"><button class="sec" role="checkbox" aria-checked="${secili}" data-e="ek-l-sec" data-x="${i}" aria-label="${kac(it.ad || 'İlaç')} seç">${P.goz(secili ? 'dolu' : 'bos', 28)}</button><button class="gov" data-e="ek-l-duzelt" data-x="${i}" aria-label="${kac(it.ad || 'İlaç')} bilgilerini düzelt">${P.hapKutu(it, 48)}<span class="orta"><span class="ad">${kac(it.ad || 'Adı okunamadı')}</span><span class="alt-yazi">${alt}</span>${etiket}</span>${P.ikon('kalem', 20)}</button></div>`;
        }).join('');
        return `${eksik.length ? P.serit('uyari', `${eksik.length} ilacın bilgisi eksik. Okunamayan bilgiyi uygulama kendisi doldurmaz: satıra dokunup siz seçin, sonra ilaç eklenebilir.`) : ''}${et.map(e => P.serit('etkilesim', `${e.duzey === 'yuksek' ? 'Yüksek risk' : 'Orta risk'}: ${e.adA} ve ${e.adB}. ${e.metin} Doktorunuza ya da eczacınıza sorun.`)).join('')}${P.bolum(`Bulunan ilaçlar (${items.length})`, `<button class="dugme metin kucuk" data-e="ek-l-hepsi">${sec.length === items.filter(it => !eksikler(it).length).length && sec.length ? 'Seçimi kaldır' : 'Tümünü seç'}</button>`)}<div class="grup">${satirlar}</div><p class="ikincil-yazi" style="padding:12px 24px 0">Soldaki daire, ilacın eklenip eklenmeyeceğini seçer. Satıra dokunursanız ilacı düzeltirsiniz.</p>`;
    }
    const listeAlt = items => { const n = items.filter(it => it.secili && !eksikler(it).length).length, hepsi = n === items.length; return P.dugme(n ? (hepsi ? `Hepsini ekle (${n})` : `Seçili ${n} ilacı ekle`) : 'Eklenecek ilaç seçin', { e: 'ek-l-ekle', kapali: !n, sinif: 'tam' }); };
    const listeTop = () => { const t = K.tepe(); return t.ad === 'tara' || t.ad === 'erecete' ? t.p : null; };
    const duzeltKapali = it => !it.ad.trim() || it.gunde == null || it.adet == null || !it.talimat;
    const duzeltAdet = it => `<div class="grup"><div class="ek-adet"><button class="ikon-dugme" data-e="ek-d-adet" data-x="-1" aria-label="${YARIM_FORM.includes(it.form) ? 'Yarım azalt' : 'Bir azalt'}" ${it.adet == null || it.adet <= adetAdim(it.form) ? 'disabled' : ''}>${P.ikon('eksi')}</button><div class="deger" aria-live="polite"><b ${it.adet == null ? 'class="ek-eksik"' : ''}>${it.adet == null ? 'Seçilmedi' : buyukIlk(K.adetYaz(it.adet))}</b><span>${K.BIRIM[it.form]}</span></div><button class="ikon-dugme" data-e="ek-d-adet" data-x="1" aria-label="${YARIM_FORM.includes(it.form) ? 'Yarım artır' : 'Bir artır'}" ${it.adet != null && it.adet >= adetUst(it.form) ? 'disabled' : ''}>${P.ikon('arti')}</button></div></div>`;
    function duzeltAc(it, erecete) {
        K.sheet({
            baslik: 'İlacı düzelt', dikey: true,
            icerik: () => `<div class="ic">${P.alan('İlaç adı', 'ek-d-ad', it.ad, { g: 'ek-d-ad-yaz', yer: 'İlacın adı', enCok: 60 })}${P.alan('Güç', 'ek-d-guc', it.guc || '', { g: 'ek-d-guc-yaz', yer: it.gucOkunmadi && !it.guc ? 'Okunamadı, kutudan yazın' : 'Örneğin 500 mg', enCok: 20 })}</div>${P.bolum('Bir defada kaç adet?', it.adet == null ? 'Okunamadı' : '')}${duzeltAdet(it)}${P.bolum('Günde kaç kez?', it.gunde ? '' : 'Okunamadı')}<div class="ic">${P.cipler([1, 2, 3, 4, 5, 6].map(n => [n, `${n} kez`]), it.gunde, 'ek-d-gunde', { ad: 'Günde kaç kez' })}</div>${it.saatler.length ? `${P.bolum('Saatler', it.saatOneri ? 'Önerilen' : '', it.saatOneri ? 'Saatler gün düzeninizden önerildi. Doz saati için doktorunuza ya da eczacınıza sorun. Değiştirmek için saate dokunun.' : 'Saate dokunarak değiştirin.')}<div class="ic cipler">${it.saatler.map(s => `<button class="cip" data-e="ek-d-saat" data-x="${s}">${P.ikon('saat', 20)}<span class="sayi">${s}</span></button>`).join('')}</div>` : ''}${P.bolum('Nasıl alınacak?', it.talimat ? '' : 'Okunamadı')}<div class="ic">${P.cipler(TALIMAT_SIRA.map(x => [x, K.TALIMAT[x]]), it.talimat, 'ek-d-talimat', { ad: 'Nasıl alınacak' })}</div><div style="height:8px"></div>${it.adetKontrol && !it.adetOnayli ? P.serit('uyari', 'Adet reçetede kesirli ya da ondalık yazıyor. Reçeteyle karşılaştırıp adedi onaylayın.') : ''}${it.inceleme && !it.onayli ? P.serit('uyari', 'Doz kesin okunamadı. Güç alanını reçeteyle karşılaştırıp onaylayın.') : ''}`,
            alt: () => `${P.dugme('Tamam', { e: 'ek-d-tamam', kapali: duzeltKapali(it) })}${P.dugme('Listeden çıkar', { tur: 'tehlike-cizgi', e: 'ek-d-cikar' })}`,
            acildi: (el, ilk) => { it._acik = true; },
            kapandi: () => { it._acik = false; },
        });
    }
    K.eylem({
        'ek-l-sec': x => { const p = listeTop(); if (!p) return; const it = p.items[Number(x)]; if (!it) return; const ek = eksikler(it); if (ek.length) { p.d = Number(x); duzeltAc(it); K.snack('Önce eksik bilgiyi tamamlayın.'); return; } it.secili = !it.secili; K.ciz(); },
        'ek-l-duzelt': x => { const p = listeTop(); if (p && p.items[Number(x)]) { p.d = Number(x); duzeltAc(p.items[Number(x)]); } },
        'ek-l-hepsi': () => { const p = listeTop(); if (!p) return; const gecerli = p.items.filter(it => !eksikler(it).length), hepsi = gecerli.length && gecerli.every(it => it.secili); gecerli.forEach(it => { it.secili = !hepsi; }); K.ciz(); },
        'ek-d-ad-yaz': v => { const p = listeTop(); if (!p || p.d == null) return; p.items[p.d].ad = v; const d = document.querySelector('[data-e="ek-d-tamam"]'); if (d) d.disabled = duzeltKapali(p.items[p.d]); },
        'ek-d-guc-yaz': v => { const p = listeTop(); if (!p || p.d == null) return; const it = p.items[p.d]; it.guc = v; if (it.inceleme && v.trim()) { it.onayli = true; } },
        'ek-d-gunde': x => { const p = listeTop(); if (!p || p.d == null) return; const it = p.items[p.d]; it.gunde = Number(x); it.saatler = it.talimat === 'before_sleep' && it.gunde === 1 ? [onerilen('gece')] : dagit(it.gunde); it.saatOneri = true; K.sheetCiz(); },
        'ek-d-adet': x => { const p = listeTop(); if (!p || p.d == null) return; const it = p.items[p.d], a = adetAdim(it.form), yon = Number(x) > 0 ? 1 : -1; it.adet = it.adet == null ? 1 : Math.max(a, Math.min(adetUst(it.form), it.adet + yon * a)); K.sheetCiz(); },
        'ek-d-talimat': x => { const p = listeTop(); if (!p || p.d == null) return; p.items[p.d].talimat = x; K.sheetCiz(); },
        'ek-d-saat': async x => { const p = listeTop(); if (!p || p.d == null) return; const it = p.items[p.d]; const s = await K.saatSor('Saati değiştir', x); if (s && s !== x && !it.saatler.includes(s)) { it.saatler = siraliSaat(it.saatler.map(a => (a === x ? s : a))); it.saatOneri = false; } duzeltAc(it); },
        'ek-d-tamam': () => { const p = listeTop(); if (!p || p.d == null) return; const it = p.items[p.d]; if (it.inceleme) it.onayli = true; if (it.adetKontrol) it.adetOnayli = true; it.ad = it.ad.trim(); if (!eksikler(it).length && !zatenVar(it)) it.secili = true; K.sheetKapat(true); K.ciz(); },
        'ek-d-cikar': () => { const p = listeTop(); if (!p || p.d == null) return; const i = p.d, it = p.items[i]; p.items.splice(i, 1); p.d = null; K.sheetKapat(true); K.ciz(); K.snack(`${it.ad || 'İlaç'} listeden çıkarıldı.`, { eylem: 'Geri al', sure: 10, fn: () => { p.items.splice(i, 0, it); K.ciz(); } }); },
        'ek-l-ekle': async () => {
            const p = listeTop(); if (!p) return; const sec = p.items.filter(it => it.secili && !eksikler(it).length); if (!sec.length) return;
            const satir = [], et = listeEtkilesim(p.items).filter(e => e.duzey === 'yuksek');
            const zaten = sec.filter(zatenVar); if (zaten.length) satir.push(`${zaten.map(i => i.ad).join(' ve ')} zaten listenizde. Yeniden eklerseniz iki ayrı alarm çalar.`);
            for (const e of et) satir.push(`${e.adA} ve ${e.adB}: ${e.metin}`);
            if (satir.length) { const ok = await K.onay({ baslik: 'Yine de eklensin mi?', metin: `${satir.join('\n\n')}\n\nDoktorunuza ya da eczacınıza sorun.`, evet: 'Yine de ekle', hayir: 'Vazgeç', vurguHayir: true }); if (!ok) return; }
            const eklenen = [];
            for (const it of sec) { const f = bos(); doldur(f, { ad: it.ad.trim(), etken: it.etken, guc: it.guc, form: it.form, renk: it.renk, renk2: it.renk2, adet: it.adet }); f.saatler = siraliSaat(it.saatler); f.saatOneri = it.saatOneri; f.talimat = it.talimat; const o = ekleIlac(f); eklenen.push({ o, dk: ilkDoz(f) }); }
            p.bitti = { eklenen, dk: eklenen.map(e => e.dk).filter(Boolean).sort((a, b) => (a.tarih + a.saat < b.tarih + b.saat ? -1 : 1))[0] };
            K.titret(30); K.yenile(); ustuneKaydir();
        },
    });
    const bittiListe = p => { const b = p.bitti, n = b.eklenen.length, hepsiBugun = b.eklenen.every(e => e.dk && e.dk.tarih === K.bugun()); return `${P.ust(`${n} ilaç eklendi`, { geri: false, alt: b.dk ? `İlk doz ${gunMetni(b.dk.tarih)} ${b.dk.saat}` : '' })}<div style="height:8px"></div>${P.grup(b.eklenen.map(({ o, dk }) => P.satir({ on: P.hapKutu(o, 48), ad: o.ad, alt: `${o.guc ? o.guc + ', ' : ''}${K.adetYaz(o.adet)} ${K.BIRIM[o.form]}, günde ${o.saatler.length} kez, ${saatYazi(o.saatler)}`, e: 'ilac-ac', x: o.id })))}<p class="ikincil-yazi" style="padding:14px 24px 0">${hepsiBugun ? 'Hepsi bugünün kutusunda görünür.' : 'Her ilaç, ilk doz gününden itibaren kutunuzda görünür.'} Stok takibini ilacın sayfasından açabilirsiniz.</p>${K.s.kullanici.misafir ? '<p class="ikincil-yazi" style="padding:8px 24px 0">İlaçlar yalnız bu telefonda saklanır.</p>' : ''}`; };
    const bittiAlt = () => `${P.dugme('Tamam', { e: 'ek-l-tamam', sinif: 'tam' })}`;
    K.eylem('ek-l-tamam', () => { const t = K.tepe(); if (t.p) t.p.cik = true; K.geri(); const u = K.tepe(); if (u.ad === 'ekle') { const f = durum(u.p); if (!degisti(f)) { f.cik = true; K.geri(); } } });
    const cikisListe = p => { if (p.bitti || p.cik) return; if (p.t && p.t.durum === 'oku') { return; } if ((p.items || []).length) { K.onay({ baslik: 'Liste silinsin mi?', metin: 'Çıkarsanız okunan ilaçlar eklenmez.', evet: 'Çık', hayir: 'Listede kal', vurguHayir: true }).then(ok => { if (ok) { p.cik = true; K.geri(); } }); return false; } };

    /* ---------- Kutuyu fotoğrafla (toplu tarama) ---------- */
    /* Kutu ad, güç ve biçimi söyler; günde kaç kez, adet ve nasıl alınacağı kutuda yazmaz: "Okunamadı" kalır ve kullanıcı seçer */
    const SAHNE_LISTE = () => [
        { ad: 'Augmentin', etken: 'amoksisilin', guc: '1000 mg', form: 'oval', renk: '#ffffff', renk2: '#c7d0d6' },
        { ad: 'Nexium', etken: 'esomeprazol', guc: '40 mg', form: 'kapsul', renk: '#b48ad8', renk2: '#f2d26b' },
        { ad: 'Coumadin', etken: 'varfarin', guc: '', gucOkunmadi: true, form: 'tablet', renk: '#f3a6b4', renk2: '#cc6a7e' },
        { ad: 'Parol', etken: 'parasetamol', guc: '500 mg', form: 'tablet', renk: '#ffffff', renk2: '#c7d0d6' },
    ].map(itemKur);
    const tt = p => p.t || (p.t = { durum: !K.s.izin.kamera ? 'sor' : !K.s.ayar.yz ? 'yz' : 'cek', adim: 0, flas: false, z: null, flasAn: false });
    const tTop = () => { const t = K.tepe(); return t.ad === 'tara' ? t.p : null; };
    function tOku(p, galeri) {
        const T = tt(p); clearTimeout(T.z); K.titret(20);
        if (K.s.cevrimdisi) { T.durum = 'hata'; K.ciz(); return; }
        T.durum = 'oku'; T.adim = 0; T.flasAn = !galeri; p.items = SAHNE_LISTE(); K.ciz();
        const tik = () => { T.z = setTimeout(() => { if (K.tepe().p !== p || T.durum !== 'oku') return; T.adim++; T.flasAn = false; K.ciz(); if (T.adim >= 4) { T.z = setTimeout(() => { if (K.tepe().p !== p || T.durum !== 'oku') return; T.durum = 'liste'; p.items.forEach(it => { it.secili = !eksikler(it).length && !zatenVar(it); }); K.ciz(); ustuneKaydir(); }, 700); } else tik(); }, 850); };
        tik();
    }
    K.ekran('tara', {
        altli: true,
        ciz(p) {
            const T = tt(p), d = T.durum;
            if (p.bitti) return bittiListe(p);
            if (d === 'liste') return `${P.ust('Kutular okundu', { alt: 'Yapay zekâ okudu; bilgileri kontrol edin', sag: P.ikonDugme('yenile', 'Yeniden çek', { e: 'ek-t-yeniden' }) })}${listeHtml(p.items)}`;
            if (d === 'sor') return `<div class="ek-kamera">${baslikKamera('Kutuları fotoğrafla', 'Yapay zekâ okur')}${pane('kamera', 'Kamera izni gerekli', 'Kutuların fotoğrafını çekmek için kameranız açılır.', `${dAna('İzin ver', 'ek-t-izin')}${dIkinci('Şimdi değil', 'ek-t-red')}`)}</div>`;
            if (d === 'red') return `<div class="ek-kamera">${baslikKamera('Kutuları fotoğrafla', 'Kamera kapalı')}${pane('kamera', 'Kamera kapalı', 'İzin vermeden fotoğraf çekilemez. İlacı elle ya da barkodla ekleyebilirsiniz.', `${dAna('İlacı elle ekle', 'ek-t-elle')}${dIkinci('Barkod tara', 'ek-t-barkod')}${dIkinci('Yine de izin ver', 'ek-t-izin')}`)}</div>`;
            if (d === 'yz') return `<div class="ek-kamera">${baslikKamera('Kutuları fotoğrafla', 'Yapay zekâ izni')}${pane('kalkan', 'Yapay zekâ ile okuma', 'Fotoğraf, ilaç adlarını ve dozları okumak için yapay zekâ hizmetine gönderilir. İzin vermezseniz hiçbir şey gönderilmez. İzni Ayarlar’dan değiştirebilirsiniz.', `${dAna('İzin ver', 'ek-t-yz')}${dIkinci('Şimdi değil', 'ek-t-yzred')}`)}</div>`;
            if (d === 'yzred') return `<div class="ek-kamera">${baslikKamera('Kutuları fotoğrafla', 'Yapay zekâ kapalı')}${pane('kalkan', 'Yapay zekâ kapalı', 'Fotoğrafla ekleme izin olmadan çalışmaz. İlacı elle ya da barkodla ekleyebilirsiniz.', `${dAna('İlacı elle ekle', 'ek-t-elle')}${dIkinci('Barkod tara', 'ek-t-barkod')}${dIkinci('Yine de izin ver', 'ek-t-yz')}`)}</div>`;
            if (d === 'hata') return `<div class="ek-kamera">${baslikKamera('Kutuları fotoğrafla', 'Okunamadı')}${pane('bulutkapali', 'Okunamadı', 'İnternet bağlantınız yok. Fotoğraf internet üzerinden okunur. Bağlanınca tekrar deneyin ya da ilacı elle ekleyin.', `${dAna('Yeniden dene', 'ek-t-cek')}${dIkinci('İlacı elle ekle', 'ek-t-elle')}`)}</div>`;
            if (d === 'oku') {
                const n = Math.min(T.adim, 4), gozler = K.DILIMLER.map((dl, i) => { const it = p.items[i], ac = i < n; return { ...dl, dozlar: ac ? [{ ilac: it, saat: '08:00', durum: 'bekliyor' }] : [], durum: ac ? 'bekliyor' : 'yok', alinan: 0, toplam: ac ? 1 : 0 }; });
                return `<div class="ek-kamera">${baslikKamera('Okunuyor', 'Yapay zekâ kutuları okuyor')}<div class="ek-sahne" style="display:grid;align-content:center;gap:22px;padding:0 20px">${T.flasAn ? '<span class="ek-flas-an"></span>' : ''}<div class="ek-oku" inert>${P.kutu(gozler, { e: 'ek-bos' })}</div><div style="text-align:center"><b style="font-size:var(--y22);display:block" role="status">${n < 4 ? `${n} / 4 okundu` : 'Liste hazırlanıyor'}</b><span style="color:var(--kutu-yazi2);font-size:var(--y17)">Her kutu bir göze yerleşir.</span></div></div><div class="ek-alt">${dIkinci('Vazgeç', 'ek-t-vazgec')}</div></div>`;
            }
            return `<div class="ek-kamera">${baslikKamera('Kutuları fotoğrafla', 'Hepsini yan yana koyun', flasDugme(T.flas, 'ek-t-flas'))}<div class="ek-sahne ${T.flas ? 'flas' : ''}">${SAHNE_KUTULAR}<span class="ek-cerceve genis" style="pointer-events:none"><i></i><i></i><i></i><i></i></span><div class="ek-yazi"><b>Kutuları ya da reçeteyi çerçeveye alın</b><span>İlaç adları net okunsun.</span></div></div><div class="ek-alt"><div class="ek-satir3"><button class="ikon-dugme" data-e="ek-t-galeri" aria-label="Galeriden seç">${P.ikon('galeri')}</button><button class="ek-deklansor" data-e="ek-t-cek" aria-label="Fotoğraf çek"></button><button class="ikon-dugme" data-e="ek-t-elle" aria-label="İlacı elle ekle">${P.ikon('kalem')}</button></div></div></div>`;
        },
        alt(p) { return p.bitti ? bittiAlt() : tt(p).durum === 'liste' ? listeAlt(p.items) : ''; },
        kapandi(p) { if (p.t) clearTimeout(p.t.z); },
        geri(p) {
            const T = tt(p);
            if (p.bitti || p.cik) return;
            if (T.durum === 'oku') { clearTimeout(T.z); T.durum = 'cek'; K.ciz(); return false; }
            return cikisListe(p);
        },
    });
    K.eylem({
        'ek-t-izin': () => { const p = tTop(); if (!p) return; K.s.izin.kamera = true; tt(p).durum = K.s.ayar.yz ? 'cek' : 'yz'; K.yenile(); },
        'ek-t-red': () => { const p = tTop(); if (p) { tt(p).durum = 'red'; K.ciz(); } },
        'ek-t-yz': () => { const p = tTop(); if (!p) return; K.s.ayar.yz = true; K.s.ayar.yzTarih = K.bugun(); tt(p).durum = K.s.izin.kamera ? 'cek' : 'sor'; K.yenile(); },
        'ek-t-yzred': () => { const p = tTop(); if (p) { tt(p).durum = 'yzred'; K.ciz(); } },
        'ek-t-flas': () => { const p = tTop(); if (p) { tt(p).flas = !tt(p).flas; K.ciz(); } },
        'ek-t-cek': () => { const p = tTop(); if (p) tOku(p, false); },
        'ek-t-galeri': () => { const p = tTop(); if (p) tOku(p, true); },
        'ek-t-vazgec': () => { const p = tTop(); if (p) { clearTimeout(tt(p).z); tt(p).durum = 'cek'; K.ciz(); } },
        'ek-t-yeniden': () => { const p = tTop(); if (!p) return; p.items = []; tt(p).durum = 'cek'; K.ciz(); },
        'ek-t-elle': () => { const t = K.tepe(); if (t.ad !== 'tara') return; t.p.cik = true; if (K.yigin[K.yigin.length - 2] && K.yigin[K.yigin.length - 2].ad === 'ekle') K.geri(); else K.degistir('ekle'); },
        'ek-t-barkod': () => K.degistir('barkod'),
    });

    /* ---------- E-reçete ---------- */
    const ORNEK_SMS = 'Sn. Hasta, 9AB87C nolu reçeteniz: 1. PAROL 500 MG (3x1 Tok) 2. AUGMENTIN BID 1000 MG (2x1 Tok) 3. NEXIUM 40 MG (1x1 Aç) 4. D VITAMINI DAMLA (1x1)';
    const RECETE_KODLARI = { '9AB87C': ORNEK_SMS };
    const et = p => p.e || (p.e = { metin: '', durum: 'gir', hata: '', kod: '', z: null });
    const eTop = () => { const t = K.tepe(); return t.ad === 'erecete' ? t.p : null; };
    /* Reçete satırı: "(GxA talimat)": G günde kaç kez, A her seferde kaç adet. Kesirli ya da ondalık adet (0.5, 1,5, 1/2) okunsa da
       listede "Adedi kontrol edin" diye işaretlenir ve kullanıcı onaylayana kadar eklenmez. Talimat yazmıyorsa okunamadı sayılır. */
    function receteCoz(metin) {
        const m = String(metin).replace(/\s+/g, ' ').trim();
        const kod = (m.match(/\b(?=[0-9A-Za-z]*\d)(?=[0-9A-Za-z]*[A-Za-z])[0-9A-Za-z]{6}\b/) || [])[0] || '';
        const parcalar = m.split(/(?:^|\s)\d{1,2}\.\s+/).slice(1);
        const items = parcalar.map(pc => {
            const par = (pc.match(/\(([^)]*)\)/) || [])[1] || '', ad0 = pc.replace(/\([^)]*\)/g, '').trim();
            const g = ad0.match(/^(.*?)\s*(\d+(?:[.,]\d+)?)\s*(mg|mcg|µg|ml|g|iu)(?![a-zA-ZçğıöşüÇĞİÖŞÜ0-9])/i);
            const adHam = (g ? g[1] : ad0).trim(), belirsizGuc = g && /^[1-9]\d{0,2}[.,]\d{3}$/.test(g[2]);
            const guc = g && !belirsizGuc ? `${g[2].replace('.', ',')} ${g[3].toLocaleLowerCase('tr') === 'iu' ? 'IU' : g[3].toLocaleLowerCase('tr')}` : '';
            const hk = kat(adHam), k = K.KATALOG.map(x => ({ x, a: kat(x.ad) })).filter(({ a }) => a.length >= 2 && (hk === a || hk.startsWith(a + ' '))).sort((a, b) => b.a.length - a.a.length)[0];
            const form = k ? k.x.form : /(?<![a-z])damla/.test(hk) ? 'damla' : /(?<![a-z])surup/.test(hk) ? 'surup' : /(?<![a-z])kaps/.test(hk) ? 'kapsul' : /(?<![a-z])krem/.test(hk) ? 'krem' : 'tablet';
            const renk = k ? [k.x.renk, k.x.renk2] : form === 'damla' ? ['#f6a53c', '#c87412'] : ['#ffffff', '#c7d0d6'];
            const pk = katla(par), fr = pk.match(/(?<![a-z0-9.])(\d+(?:\.\d+)?)\s*[x*]\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)(?![a-z0-9.])/);
            const gundeSayi = fr ? Number(fr[1]) : NaN, gunde = Number.isInteger(gundeSayi) && gundeSayi >= 1 && gundeSayi <= 6 ? gundeSayi : null;
            let adet = null, adetKontrol = false;
            if (fr) {
                const kes = fr[2].match(/^(\d+)\s*\/\s*(\d+)$/), v = kes ? Number(kes[1]) / Number(kes[2]) : Number(fr[2]);
                if (adetGecerli(v, form)) { adet = v; adetKontrol = v % 1 !== 0 || /[./]/.test(fr[2]); }
            }
            const talimat = /(?<![a-z0-9])(?:yatmadan|yatarken)/.test(pk) ? 'before_sleep' : /(?<![a-z0-9])ac(?![a-z0-9])/.test(pk) ? 'empty_stomach' : /(?<![a-z0-9])tok(?![a-z0-9])/.test(pk) ? 'after_meal' : /yemek(?:ten|lerden) once/.test(pk) ? 'before_meal' : /(?<![a-z0-9])yemekle/.test(pk) ? 'with_meal' : null;
            return itemKur({ ad: k ? k.x.ad : baslikYaz(adHam), etken: k ? k.x.etken : '', guc, form, renk: renk[0], renk2: renk[1], adet, adetKontrol, gunde, talimat, inceleme: !guc, gucOkunmadi: false });
        });
        return { kod, items };
    }
    function receteGoster(p, sonuc) {
        const E = et(p);
        E.kod = sonuc.kod; p.items = sonuc.items; E.durum = 'sonuc';
        p.items.forEach(it => { it.secili = !eksikler(it).length && !zatenVar(it); });
        K.ciz(); ustuneKaydir();
    }
    K.ekran('erecete', {
        altli: true,
        ciz(p) {
            const E = et(p);
            if (p.bitti) return bittiListe(p);
            if (E.durum === 'coz') return `${P.ust('E-reçete', { alt: 'Reçete çözümleniyor' })}${P.bos('Reçete okunuyor', 'Kod ve ilaç satırları ayrıştırılıyor.', '', `<span class="ek-onhap kutu-zemin" style="margin-bottom:6px">${P.ikon('belge', 36)}</span>`)}`;
            if (E.durum === 'sonuc') return `${P.ust('E-reçete', { alt: E.kod ? `Reçete no ${E.kod}` : 'Reçete çözüldü', sag: P.ikonDugme('yenile', 'Başka reçete', { e: 'ek-e-yeniden' }) })}${listeHtml(p.items)}`;
            if (E.durum === 'yz') return `${P.ust('E-reçete', { alt: 'Yapay zekâ izni' })}${P.bos('Yapay zekâ ile okuma', 'Yapıştırdığınız reçete metni, ilaç adlarını ve dozları ayrıştırmak için uygulamanın sunucusu üzerinden yapay zekâ hizmetine gönderilir. İzin vermezseniz hiçbir şey gönderilmez. İzni Ayarlar’dan değiştirebilirsiniz.', `${P.dugme('İzin ver', { e: 'ek-e-yz' })}<div style="height:10px"></div>${P.dugme('Şimdi değil', { tur: 'ikincil', e: 'ek-e-yzred' })}`)}`;
            if (E.durum === 'yzred') return `${P.ust('E-reçete', { alt: 'Yapay zekâ kapalı' })}${P.bos('Yapay zekâ kapalı', 'Reçete metni izin olmadan çözümlenmez. İlacı adıyla ekleyebilirsiniz.', `${P.dugme('İlacı adıyla ekle', { e: 'ek-e-adla', ikon: 'hap' })}<div style="height:10px"></div>${P.dugme('Yine de izin ver', { tur: 'ikincil', e: 'ek-e-yz' })}`)}`;
            if (E.durum === 'kod') return `${P.ust('E-reçete', { alt: `Reçete no ${E.kod}` })}${P.bos('Reçete kodu algılandı', 'Bu koda bağlı ilaç listesi bulunamadı. İlacın adını yazarak devam edebilirsiniz.', P.dugme('İlacı adıyla ekle', { e: 'ek-e-adla', ikon: 'hap' }), '')}<div class="ic dugmeler dikey" style="padding-top:0">${P.dugme('Başka kod dene', { tur: 'ikincil', e: 'ek-e-yeniden' })}</div>`;
            return `${P.ust('E-reçete', { alt: 'SMS ya da reçete kodu' })}<div class="ek-icerik"><p class="ek-ipucu">Doktorunuzdan gelen SMS’i ya da e-reçete kodunu yapıştırın. Metin, çözümlenmek için yapay zekâ hizmetine gönderilir.</p>${P.alan('Reçete metni ya da kodu', 'ek-e-metin', E.metin, { g: 'ek-e-yaz', cok: true, yer: 'Örneğin 9AB87C', hata: E.hata })}</div>
            <div class="ic dugmeler" style="padding-top:0"><button class="dugme ikincil" data-e="ek-e-pano">${P.ikon('kopya', 22)}<span>Panodan yapıştır</span></button></div>
            <div class="ic" style="padding-top:8px">${P.dugme('Örnek kodu doldur', { tur: 'metin', e: 'ek-e-ornek', sinif: 'tam' })}</div>${K.s.cevrimdisi ? `<div style="height:8px"></div>${P.serit('uyari', 'İnternet yok. Reçete çözümlemek için bağlantı gerekir; bağlanınca yeniden deneyin.')}` : ''}`;
        },
        alt(p) { const E = et(p); if (p.bitti) return bittiAlt(); if (E.durum === 'sonuc') return listeAlt(p.items); if (E.durum === 'gir') return P.dugme('Reçeteyi çözümle', { e: 'ek-e-coz', kapali: !E.metin.trim(), sinif: 'tam' }); return ''; },
        kapandi(p) { if (p.e) clearTimeout(p.e.z); },
        geri(p) { const E = et(p); if (p.bitti || p.cik) return; if (E.durum === 'coz') { clearTimeout(E.z); E.durum = 'gir'; K.ciz(); return false; } if (E.durum === 'sonuc') return cikisListe(p); if (E.durum === 'yz' || E.durum === 'yzred') { E.durum = 'gir'; K.ciz(); return false; } if (E.durum === 'kod') { E.durum = 'gir'; K.ciz(); return false; } },
    });
    K.eylem({
        'ek-e-yaz': v => { const p = eTop(); if (!p) return; const E = et(p); const bosluk = !E.metin.trim() !== !v.trim(); E.metin = v; if (E.hata) { E.hata = ''; K.ciz(); return; } const d = document.querySelector('[data-e="ek-e-coz"]'); if (d) d.disabled = !v.trim(); },
        'ek-e-ornek': () => { const p = eTop(); if (!p) return; et(p).metin = ORNEK_SMS; et(p).hata = ''; K.ciz(); },
        'ek-e-pano': async () => { const p = eTop(); if (!p) return; try { const t = await navigator.clipboard.readText(); if (t && t.trim()) { et(p).metin = t; et(p).hata = ''; K.ciz(); return; } K.snack('Panoda metin yok. SMS’i kopyalayıp tekrar deneyin.'); } catch (e) { K.snack('Pano okunamadı. Metni alana yapıştırın.'); } },
        'ek-e-coz': () => {
            const p = eTop(); if (!p) return; const E = et(p), sonuc = receteCoz(E.metin);
            if (!K.s.ayar.yz) { E.durum = 'yz'; K.ciz(); return; } /* metin yapay zekâ hizmetine gider: izin yoksa çözümlenmez */
            if (!sonuc.items.length && !sonuc.kod) { E.hata = 'Metinde reçete kodu ya da ilaç bulunamadı. SMS’in tamamını yapıştırın.'; K.ciz(); return; }
            if (K.s.cevrimdisi) { E.hata = 'İnternet yok. Reçete çözümlemek için bağlantı gerekir; bağlanınca yeniden deneyin.'; K.ciz(); return; }
            E.durum = 'coz'; K.ciz();
            E.z = setTimeout(() => {
                if (K.tepe().p !== p || E.durum !== 'coz') return;
                if (sonuc.items.length) { receteGoster(p, sonuc); return; }
                const bilinen = RECETE_KODLARI[sonuc.kod.toUpperCase()];
                if (bilinen) receteGoster(p, receteCoz(bilinen)); else { E.kod = sonuc.kod; E.durum = 'kod'; K.ciz(); }
            }, 1300);
        },
        'ek-e-yz': () => { const p = eTop(); if (!p) return; K.s.ayar.yz = true; K.s.ayar.yzTarih = K.bugun(); et(p).durum = 'gir'; K.yenile(); },
        'ek-e-yzred': () => { const p = eTop(); if (p) { et(p).durum = 'yzred'; K.ciz(); } },
        'ek-e-yeniden': () => { const p = eTop(); if (!p) return; const E = et(p); E.durum = 'gir'; E.metin = ''; E.hata = ''; p.items = []; K.ciz(); },
        'ek-e-adla': () => { const y = K.yigin, alt = y[y.length - 2]; const t = K.tepe(); t.p.cik = true; if (alt && alt.ad === 'ekle') K.geri(); else K.degistir('ekle'); },
    });
})();
