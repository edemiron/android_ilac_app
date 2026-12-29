/* Aile: Bakıcı (Aile), hastanın kutusu, davet kabul, eczane ve reçeteler, bildirim merkezi, acil durum (SOS).
   Eylem öneki: ai-. Geçici durum bu dosyadaki D içinde, kalıcı veri K.s içinde durur. */
(function () {
    const K = window.K, P = window.P, kac = K.kac;
    const telefon = document.querySelector('.telefon');

    document.head.insertAdjacentHTML('beforeend', `<style>
.ai-kart{display:block;width:calc(100% - 32px);margin:0 16px 12px;padding:14px 16px 16px;border-radius:20px;background:var(--yuzey);text-align:left}
.ai-kart:active{background:var(--yuzey2)}
.ai-kart-ust{display:flex;align-items:center;gap:14px}
.ai-kart-ust .orta{flex:1;min-width:0}
.ai-ad{display:block;font-size:var(--y17);font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.ai-alt{display:block;font-size:var(--y15);color:var(--murekkep2);line-height:1.35}
.ai-mini{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0 12px;padding:6px 6px 8px;border-radius:16px;background:var(--kutu-kapak);color:#fff}
.ai-g{display:block;text-align:center}
.ai-gy{display:grid;place-items:center;height:42px;border-radius:10px;background:var(--kutu-goz);font-weight:800;font-size:var(--y17)}
.ai-g.alindi .ai-gy{background:var(--kutu-kapak2);color:#fff}
.ai-g.kacti .ai-gy,.ai-g.gecikti .ai-gy{box-shadow:0 0 0 2px var(--kutu-kacti);color:var(--kutu-kacti-yazi)}
.ai-g.yok .ai-gy{opacity:.45}
.ai-gk{display:block;margin-top:4px;font-size:var(--y14);color:var(--kutu-yazi2);line-height:1.2}
.ai-cumle{display:flex;align-items:center;gap:10px;font-weight:700;font-size:var(--y17);line-height:1.3}
.ai-cumle.kacti{color:var(--tehlike)}
.ai-cumle > span{min-width:0}
.ai-ik{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--yuzey2);flex:none}
.ai-ks{padding:0 8px 0 0}
.ai-ks-ana{flex:1;min-width:0;display:flex;align-items:center;gap:14px;min-height:66px;padding:11px 0 11px 16px;text-align:left}
.ai-bolge{margin:0 16px;padding:10px 12px 18px;border-radius:26px}
.ai-bolge .doz-alani{padding:16px 4px 0}
.ai-bolge .doz-ilac .ad{font-size:var(--y19)}
.ai-bolge-not{color:var(--kutu-yazi2);font-size:var(--y15);margin-top:12px}
.ai-isaret{display:block;color:var(--kutu-yazi2);font-size:var(--y14);font-weight:400}
.ai-hafta{display:flex;justify-content:space-between;gap:4px;padding-top:14px}
.ai-hg{display:grid;justify-items:center;gap:4px;font-size:var(--y14);color:var(--murekkep2)}
.ai-qr{display:grid;justify-items:center;gap:12px;padding:4px 22px 8px;text-align:center}
.ai-qr svg{width:216px;height:216px;border-radius:14px;background:#fff;box-shadow:0 0 0 1.5px var(--cizgi)}
.ai-kodu{font-size:calc(34px * min(var(--o),1.3));font-weight:800;letter-spacing:.16em;margin-right:-.16em;font-variant-numeric:tabular-nums;line-height:1.1}
.ai-vf{position:relative;margin:4px 22px 12px;height:280px;border-radius:20px;background:var(--kutu);overflow:hidden;display:grid;place-items:center;color:var(--kutu-yazi2)}
.ai-vf i{position:absolute;width:46px;height:46px;border:5px solid #fff}
.ai-vf i:nth-of-type(1){left:44px;top:44px;border-right:0;border-bottom:0;border-radius:14px 0 0 0}
.ai-vf i:nth-of-type(2){right:44px;top:44px;border-left:0;border-bottom:0;border-radius:0 14px 0 0}
.ai-vf i:nth-of-type(3){left:44px;bottom:44px;border-right:0;border-top:0;border-radius:0 0 0 14px}
.ai-vf i:nth-of-type(4){right:44px;bottom:44px;border-left:0;border-top:0;border-radius:0 0 14px 0}
.ai-vf b{position:absolute;left:56px;right:56px;height:3px;border-radius:2px;background:var(--aldim);animation:aiTara 1.6s ease-in-out infinite alternate}
@keyframes aiTara{from{top:60px}to{top:216px}}
#ai-kod{letter-spacing:.2em;font-weight:700;text-align:center;font-size:var(--y22)}
#ai-kod::placeholder{letter-spacing:.08em;font-weight:400}
.ai-sonuc{display:grid;justify-items:center;gap:10px;padding:8px 24px 12px;text-align:center}
.ai-sonuc h3{font-size:var(--y22)}
.ai-sonuc p{color:var(--murekkep2)}
.ai-alinti{font-weight:600;color:var(--murekkep) !important}
.ai-saat{font-size:var(--y19);font-weight:800;font-variant-numeric:tabular-nums;min-width:58px}
.ai-liste-oge{display:flex;align-items:center;gap:14px;padding:14px 22px}
.ai-liste-oge + .ai-liste-oge{border-top:1px solid var(--cizgi)}
.ai-liste-oge b{display:block;font-size:var(--y22);line-height:1.2}
.ai-etiket{font-weight:600;font-size:var(--y15);padding:6px 20px 8px;color:var(--murekkep)}
.ai-kim{display:grid;gap:2px}
.ai-et{font-size:var(--y15);color:var(--murekkep2)}
.ai-dg{font-size:var(--y17);font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.ai-dg.b{font-size:var(--y22);font-weight:800}
.ai-bos{color:var(--murekkep2);font-weight:400}
.ai-sos{position:absolute;inset:0;z-index:78;background:var(--zemin);color:var(--murekkep);overflow-y:auto;padding-bottom:48px;scrollbar-width:none;animation:belir .18s}
.ai-sos::-webkit-scrollbar{display:none}
.ai-sos > .ust{position:sticky;top:0;z-index:3;background:var(--zemin)}
.ai-kim2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ai-112{width:100%;min-height:108px;display:flex;align-items:center;gap:16px;padding:16px 20px;border-radius:20px;background:var(--tehlike-dolgu);color:#fff;text-align:left}
.ai-112:active{transform:scale(.985)}
.ai-112 b{display:block;font-size:var(--y30);line-height:1.1;font-weight:800}
.ai-112 small{display:block;font-size:var(--y15);margin-top:4px}
.ai-siren-bant{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:16px;background:var(--tehlike-zemin);color:var(--tehlike);margin:12px 0}
.ai-siren-bant b{display:block;font-size:var(--y19)}
.ai-siren-bant span{font-size:var(--y15)}
.ai-ara{position:absolute;inset:0;z-index:79;display:flex;flex-direction:column;align-items:center;text-align:center;padding:92px 24px 52px;overflow-y:auto}
.ai-ara h2{font-size:var(--y30);line-height:1.15}
.ai-ara p{color:var(--kutu-yazi2);font-size:var(--y17)}
.ai-sayac{font-size:calc(150px * min(var(--o),1.2));font-weight:700;line-height:1;font-variant-numeric:tabular-nums;margin:26px 0 8px}
.ai-halka{width:104px;height:104px;border-radius:50%;background:var(--kutu-kapak);display:grid;place-items:center;margin:56px 0 64px;position:relative;flex:none}
.ai-halka::before,.ai-halka::after{content:'';position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 2px var(--kutu-kapak2);animation:aiDalga 2s ease-out infinite}
.ai-halka::after{animation-delay:1s}
@keyframes aiDalga{from{transform:scale(1);opacity:.9}to{transform:scale(2);opacity:0}}
.ai-ara .esnek{flex:1;min-height:20px}
.ai-ara-dugme{width:100%;min-height:88px;border-radius:18px;font-size:calc(27px * min(var(--o),1.2));font-weight:800;color:#fff;display:flex;align-items:center;justify-content:center;gap:12px;flex:none}
.ai-ara-dugme.cerceve{box-shadow:inset 0 0 0 2px #fff}
.ai-ara-dugme.kirmizi{background:var(--tehlike-dolgu)}
.ai-ara-dugme + .ai-ara-dugme{margin-top:12px}
.ai-ara .kucuk{font-size:var(--y14);margin-top:14px}
.telefon.ai-sos-acik .durum-cubugu{background:transparent !important;color:var(--murekkep) !important}
.telefon.ai-ara-acik .durum-cubugu{background:transparent !important;color:#fff !important}
.telefon.ai-ara-acik .tutamac::after{background:#fff}
</style>`);

    /* ---------- Yardımcılar ---------- */
    const D = { sekme: null, dv: null, kod: '', kodTohum: null, kodHata: '', onizleme: null, kodYuk: false, ez: 'eczane', il: '', ilce: '', yeni: new Set(), bd: 'gecmis', goz: null, gozHasta: null, hm: null, hmB: null, rc: null };
    const ilkAd = ad => String(ad || '').split(' ')[0];
    const birlestir = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ve ${l[l.length - 1]}`);
    const gunFark = a => K.gunFark(K.bugun(), a);
    const kalanYazi = a => { const n = gunFark(a); return n < 0 ? 'Süresi doldu' : n === 0 ? 'Bugün doluyor' : `${n} gün kaldı`; };
    const bas = ad => String(ad || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr');
    const IZIN_AD = { uyari: 'doz uyarıları', takvim: 'takvim', gecmis: 'geçmiş' };
    const izinYazi = iz => { const l = Object.keys(IZIN_AD).filter(k => iz && iz[k]).map(k => IZIN_AD[k]); return l.length ? `Görür: ${birlestir(l)}` : 'Yalnız acil durum çağrılarını alır'; };
    const tohum = s => { let x = 2166136261; for (const c of s) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } x ^= x >>> 13; x = Math.imul(x, 1540483477); x ^= x >>> 15; return (x >>> 0) / 4294967296; };
    const altSatir = d => `${K.dozYaz(d.ilac)}${d.ilac.talimat !== 'any_time' ? `, ${K.TALIMAT[d.ilac.talimat].toLocaleLowerCase('tr')}` : ''}`;
    const odakla = (id, sonaGit) => { const i = document.getElementById(id); if (i) { i.focus(); if (sonaGit && i.setSelectionRange) try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) { /* tür desteklemiyor */ } } };

    function girisGerek(metin) {
        K.sheet({ baslik: 'Giriş yapmanız gerekiyor', icerik: `<p>${kac(metin)}</p>`, dikey: true, alt: `${P.dugme('Giriş yap ya da hesap aç', { e: 'ai-giris' })}${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}` });
    }
    K.eylem('ai-giris', () => { K.sheetKapat(true); K.git('giris'); });

    /* ---------- Hasta verisi: gün dönünce sıfırlanır, geç kalan doz zamanla geciker ---------- */
    function hastaGuncel(h) {
        const bugun = K.bugun();
        if (h.gun !== bugun) { if (h.gun) for (const d of h.dozlar) { d.durum = 'bekliyor'; d.t = null; d.isaret = null; } h.gun = bugun; }
        const an = Math.floor(K.simdiDk());
        for (const d of h.dozlar) { if (d.durum === 'alindi') continue; const f = an - K.saatDk(d.saat); d.durum = f > 60 ? 'kacti' : f > 5 ? 'gecikti' : 'bekliyor'; }
        return h;
    }
    setInterval(() => { try { if (K.s && K.s.hastalar) K.s.hastalar.forEach(hastaGuncel); } catch (e) { /* veri henüz yok */ } }, 5000);

    const gecmi = d => d.durum === 'gecikti' || d.durum === 'kacti';
    function hastaGozler(h) {
        return K.DILIMLER.map(dl => {
            const ds = h.dozlar.filter(d => K.dilim(d.saat) === dl.id).map(d => ({ ilac: d, saat: d.saat, durum: d.durum, ref: d }));
            let durum = 'yok';
            if (ds.length) durum = ds.every(d => d.durum === 'alindi') ? 'alindi' : ds.some(d => d.durum === 'kacti') ? 'kacti' : ds.some(d => d.durum === 'gecikti') ? 'gecikti' : 'bekliyor';
            return { ...dl, dozlar: ds, durum, alinan: ds.filter(d => d.durum === 'alindi').length, toplam: ds.length };
        });
    }
    function hastaCumle(h) {
        if (h.izin.takvim === false) return { tur: 'kilit', y: 'Dozlarını görme izniniz yok' };
        const ds = h.dozlar.slice().sort((a, b) => (a.saat < b.saat ? -1 : 1));
        if (!ds.length) return { tur: 'bos', y: 'Bugün planlı doz yok' };
        const gec = ds.filter(gecmi);
        if (gec.length) { const d = gec[0], ayni = gec.filter(x => x.saat === d.saat), fark = Math.floor(K.simdiDk()) - K.saatDk(d.saat); return { tur: 'kacti', y: `${d.saat} dozunu işaretlemedi`, alt: `${ayni.map(x => x.ad).join(', ')}, ${K.sureYaz(fark)} geçti${gec.length > ayni.length ? ', daha fazlası var' : ''}` }; }
        const bek = ds.filter(d => d.durum === 'bekliyor');
        if (bek.length) return { tur: 'bekliyor', y: `Sıradaki doz ${bek[0].saat}`, alt: bek.filter(x => x.saat === bek[0].saat).map(x => x.ad).join(', ') };
        return { tur: 'alindi', y: 'Bugünkü dozların hepsi alındı' };
    }
    const cumleIkon = c => ({ kacti: P.goz('kacti', 24), alindi: P.goz('alindi', 24), bekliyor: P.ikon('saat', 22), kilit: P.ikon('kilit', 22), bos: P.ikon('kutu', 22) })[c.tur];
    const gozIcerik = x => (x.durum === 'alindi' ? P.ikon('tik', 22) : x.durum === 'kacti' || x.durum === 'gecikti' ? '!' : x.durum === 'bekliyor' ? P.hap(x.dozlar.find(d => d.durum !== 'alindi').ilac, 28) : '');

    /* ====================================================================
       1. AİLE (bakici)
       ==================================================================== */
    function hastaKart(h) {
        hastaGuncel(h);
        const c = hastaCumle(h), g = hastaGozler(h), gorur = h.izin.takvim !== false;
        return `<button class="ai-kart" data-e="git" data-x="hasta" data-p='${kac(JSON.stringify({ id: h.id }))}' aria-label="${kac(`${h.ad}, ${h.yakinlik}. ${c.y}. Kutusunu aç`)}">
            <span class="ai-kart-ust">${P.avatar(h.ad, 44)}<span class="orta"><span class="ai-ad">${kac(h.ad)}</span><span class="ai-alt">${kac(h.yakinlik)}, ${kac(h.son)} güncellendi</span></span>${P.ikon('ileri', 20)}</span>
            ${gorur ? `<span class="ai-mini" aria-hidden="true">${g.map(x => `<span class="ai-g ${x.durum}"><span class="ai-gy">${gozIcerik(x)}</span><span class="ai-gk">${x.ad}</span></span>`).join('')}</span>` : '<span style="display:block;height:12px"></span>'}
            <span class="ai-cumle ${c.tur}">${cumleIkon(c)}<span>${kac(c.y)}</span></span>
            ${c.alt ? `<span class="ai-alt" style="margin-top:2px;padding-left:34px">${kac(c.alt)}</span>` : ''}
        </button>`;
    }

    function takipSekme() {
        const l = K.s.hastalar.slice().sort((a, b) => Number(b.dozlar.some(gecmi)) - Number(a.dozlar.some(gecmi)));
        if (!l.length) return P.bos('Henüz takip ettiğiniz biri yok', 'Yakınınızın verdiği davet kodunu girerek ya da QR kodunu tarayarak ilaç takibine katılın.', P.dugme('Kodla ya da QR ile katıl', { e: 'git', x: 'davet', ikon: 'qr' }));
        return `${P.bolum('Bugünkü kutuları', `${l.length} kişi`)}${l.map(hastaKart).join('')}${P.grup(P.satir({ ikon: 'qr', ad: 'Yeni kişi ekle', alt: 'Davet kodunu girin ya da QR kodu tarayın', e: 'git', x: 'davet' }))}`;
    }

    function izleyenSekme() {
        const bakicilar = K.s.bakicilar, davetler = K.s.davetler, u = K.s.kullanici, bugun = K.bugun();
        let h = '';
        if (!u.misafir && !K.s.ayar.bulut) h += P.serit('bulutkapali', 'Bulut eşitlemesi kapalı. Yakınlarınız yeni dozlarınızı göremez ve bildirim almaz. Acil durum çağrısı bundan etkilenmez.', { e: 'ai-bulut-ac', dugme: 'Eşitlemeyi aç' });
        h += `<div class="ic" style="padding-top:4px">${P.dugme('Yakınımı davet et', { e: 'ai-davet-et', ikon: 'kisiler', sinif: 'tam buyuk' })}</div>`;
        h += P.bolum('Sizi izleyenler', bakicilar.length ? `${bakicilar.length} kişi` : '', 'Yakınlarınız yalnız izin verdiğiniz bilgileri görür. Kaldırdığınızda erişimleri hemen biter.');
        h += bakicilar.length
            ? P.grup(bakicilar.map(b => `<div class="satir ai-ks"><button class="ai-ks-ana" data-e="ai-izin" data-x="${kac(b.id)}" aria-label="${kac(`${b.ad}, neleri görebileceğini düzenle`)}">${P.avatar(b.ad, 44)}<span class="orta"><span class="ad" style="display:block">${kac(b.ad)}</span><span class="alt-yazi" style="display:block">${kac(b.yakinlik)}</span><span class="alt-yazi" style="display:block">${kac(izinYazi(b.izin))}</span></span></button>${P.ikonDugme('cop', `${b.ad} yakınını kaldır`, { e: 'ai-kaldir', x: b.id, sinif: 'sade' })}</div>`))
            : P.grup(P.satir({ ikon: 'kalkan', ad: 'Henüz kimse sizi izlemiyor', alt: 'Davet ettiğiniz yakınınız kodu girince burada görünür.' }));
        if (davetler.length) {
            h += P.bolum('Bekleyen davetler', `${davetler.length} davet`);
            h += P.grup(davetler.map(d => { const bitti = d.bitis < bugun; return `<div class="satir ai-ks" style="padding:11px 8px 11px 16px"><span class="orta"><span class="ad" style="display:block">${d.eposta ? kac(d.eposta) : 'Açık davet kodu'}</span><span class="alt-yazi" style="display:block">Kod ${kac(d.id)}</span><span class="alt-yazi" style="display:block">${bitti ? 'Süresi doldu' : `${kac(K.tarihYaz(d.bitis, false))} tarihine kadar geçerli`}</span></span>${bitti ? '' : P.ikonDugme('qr', `${d.id} davetinin QR kodunu göster`, { e: 'ai-davet-ac', x: d.id, sinif: 'sade' })}${P.ikonDugme('kapat', `${d.id} davetini iptal et`, { e: 'ai-davet-iptal', x: d.id, sinif: 'sade' })}</div>`; }));
        }
        return h;
    }

    K.ekran('bakici', {
        canli: true,
        ciz(p) {
            const t = K.tepe();
            if (p && p.sekme && !t.sekmeTamam) { D.sekme = p.sekme; t.sekmeTamam = true; } /* K.git('bakici', { sekme }) yalnız ilk çizimde uygulanır */
            D.sekme = D.sekme || (K.s.hastalar.length ? 'takip' : 'izleyen');
            const u = K.s.kullanici;
            return `${P.ust('Aile')}
            ${u.misafir ? P.serit('bulutkapali', 'Canlı takip için giriş yapın. Aile takibi, dozlarınızı yakınlarınızla bulut üzerinden eşitler.', { e: 'ai-giris', dugme: 'Giriş yap' }) : ''}
            ${K.s.cevrimdisi ? P.serit('bulutkapali', 'İnternet yok. Kişilerin son bilinen durumu gösteriliyor, davet göndermek için bağlantı gerekir.', { tur: 'bilgi' }) : ''}
            ${P.segment([['takip', 'Takip ettiklerim'], ['izleyen', 'Beni izleyenler']], D.sekme, 'ai-segment', 'Aile bölümü')}
            ${D.sekme === 'takip' ? takipSekme() : izleyenSekme()}`;
        },
    });
    K.eylem('ai-segment', x => { D.sekme = x; K.ciz(); });

    /* --- Bulut eşitleme --- */
    K.eylem('ai-bulut-ac', async () => {
        const ok = await K.onay({ baslik: 'Bulut eşitlemesi açılsın mı?', metin: 'Dozlarınız ve ilaç listeniz bulutta eşitlenir ve yalnız izin verdiğiniz yakınlarınızla paylaşılır. Dilediğiniz zaman Ayarlar bölümünden kapatabilirsiniz.', evet: 'Eşitlemeyi aç', hayir: 'Şimdi değil' });
        if (!ok) return;
        K.s.ayar.bulut = true; K.yenile(); K.snack('Bulut eşitlemesi açıldı');
    });

    /* --- Davet oluşturma: QR, WhatsApp, kod, e-posta --- */
    const KARAK = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const kodUret = () => { let k; do { k = Array.from({ length: 6 }, () => KARAK[Math.floor(Math.random() * KARAK.length)]).join(''); } while (K.s.davetler.some(d => d.id === k)); return k; };

    /* QR görünümlü çizim: sabit renkli (okunabilirlik için beyaz zemin, koyu modül) */
    function qrSvg(kod) {
        const N = 25, m = Array.from({ length: N }, () => Array(N).fill(null));
        const bulucu = (x, y) => { for (let j = -1; j <= 7; j++) for (let i = -1; i <= 7; i++) { const xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= N || yy >= N) continue; const dis = i < 0 || i > 6 || j < 0 || j > 6; const cerceve = i === 0 || i === 6 || j === 0 || j === 6; const ic = i >= 2 && i <= 4 && j >= 2 && j <= 4; m[yy][xx] = dis ? 0 : cerceve || ic ? 1 : 0; } };
        bulucu(0, 0); bulucu(N - 7, 0); bulucu(0, N - 7);
        for (let i = 8; i < N - 8; i++) { m[6][i] = i % 2 === 0 ? 1 : 0; m[i][6] = i % 2 === 0 ? 1 : 0; }
        for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) m[18 + j][18 + i] = Math.max(Math.abs(i), Math.abs(j)) === 1 ? 0 : 1;
        m[N - 8][8] = 1;
        let h = 2166136261; for (const c of kod) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h = h || 1;
        const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (m[y][x] === null) m[y][x] = rnd() < 0.5 ? 1 : 0;
        let d = '';
        for (let y = 0; y < N; y++) { let x = 0; while (x < N) { if (m[y][x]) { let n = 0; while (x + n < N && m[y][x + n]) n++; d += `M${x} ${y}h${n}v1h-${n}z`; x += n; } else x++; } }
        return `<svg viewBox="-4 -4 33 33" role="img" aria-label="Davet QR kodu, kod ${kac(kod)}" shape-rendering="crispEdges"><rect x="-4" y="-4" width="33" height="33" fill="#ffffff"/><path d="${d}" fill="#10201d"/></svg>`;
    }

    const davetBaslik = () => (D.dv && D.dv.adim === 'eposta' ? 'E-posta ile davet' : 'Davet kodunuz');
    const davetIcerik = () => {
        const d = D.dv, inv = K.s.davetler.find(x => x.id === d.kod);
        if (d.adim === 'eposta') return `<p>Davet kodunu e-postayla göndeririz. Yakınınız kodu uygulamada Aile bölümüne girer.</p><div class="ic">${P.alan('Yakınınızın e-posta adresi', 'ai-ep', d.ep, { g: 'ai-ep-g', tur: 'email', yer: 'ornek@eposta.com', hata: d.hata, enter: 'ai-ep-gonder' })}</div>`;
        return `<div class="ai-qr">${qrSvg(d.kod)}<div class="ai-kodu" aria-label="Davet kodu ${kac(d.kod.split('').join(' '))}">${kac(d.kod)}</div><p style="color:var(--murekkep2)">Yakınınız uygulamada Aile bölümünden kodu girer ya da QR kodu tarar.${inv ? ` Kod ${kac(K.tarihYaz(inv.bitis, false))} tarihine kadar geçerli.` : ''}</p></div>`;
    };
    const davetAlt = () => {
        const d = D.dv;
        if (d.adim === 'eposta') return `${P.dugme('Daveti gönder', { e: 'ai-ep-gonder', ikon: 'eposta' })}${P.dugme('Geri', { tur: 'metin', e: 'ai-ep-geri' })}`;
        const kop = d.kopya === true ? P.dugme('Kopyalandı', { tur: 'ikincil', e: 'ai-kopyala', x: d.kod, ikon: 'tik' }) : d.kopya === 'hata' ? P.dugme('Kopyalanamadı, kodu elle yazın', { tur: 'ikincil', e: 'ai-kopyala', x: d.kod, ikon: 'kopya' }) : P.dugme('Kodu kopyala', { tur: 'ikincil', e: 'ai-kopyala', x: d.kod, ikon: 'kopya' });
        return `${P.dugme('WhatsApp ile gönder', { e: 'demo-dis', x: 'WhatsApp', ikon: 'mesaj' })}${kop}${P.dugme('E-posta ile gönder', { tur: 'ikincil', e: 'ai-ep-ac', ikon: 'eposta' })}`;
    };
    function davetSheet(kod) {
        const inv = K.s.davetler.find(x => x.id === kod);
        D.dv = { kod, adim: 'kod', ep: (inv && inv.eposta) || '', hata: '', kopya: false };
        K.sheet({ baslik: davetBaslik, icerik: davetIcerik, alt: davetAlt, dikey: true, kapandi: () => { if (D.dv) clearTimeout(D.dv.z); } });
    }
    K.eylem('ai-davet-et', () => {
        if (K.s.kullanici.misafir) return girisGerek('Yakınlarınızı davet etmek için giriş yapmanız gerekir. Aile takibi, dozlarınızı bulut üzerinden eşitler.');
        if (K.s.cevrimdisi) return K.snack('İnternet yok. Davet oluşturmak için bağlantı gerekir.');
        let d = K.s.davetler.find(x => !x.eposta && x.bitis >= K.bugun());
        if (!d) { d = { id: kodUret(), eposta: '', bitis: K.gunEkle(K.bugun(), 7) }; K.s.davetler.unshift(d); K.yenile(); }
        davetSheet(d.id);
    });
    K.eylem('ai-davet-ac', x => davetSheet(x));
    K.eylem('ai-kopyala', async x => {
        const d = D.dv; if (!d) return;
        let ok = false; try { await navigator.clipboard.writeText(x); ok = true; } catch (e) { ok = false; }
        d.kopya = ok ? true : 'hata'; K.sheetCiz();
        clearTimeout(d.z); d.z = setTimeout(() => { d.kopya = false; if (K._sheet) K.sheetCiz(); }, 2500);
    });
    K.eylem('ai-ep-ac', () => { D.dv.adim = 'eposta'; D.dv.hata = ''; K.sheetCiz(); odakla('ai-ep', true); });
    K.eylem('ai-ep-geri', () => { D.dv.adim = 'kod'; K.sheetCiz(); });
    K.eylem('ai-ep-g', v => { D.dv.ep = v; });
    K.eylem('ai-ep-gonder', () => {
        const d = D.dv; if (!d || d.adim !== 'eposta') return;
        const ep = (d.ep || '').trim().toLowerCase();
        const hata = !ep ? 'Yakınınızın e-posta adresini yazın.'
            : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ep) ? 'E-posta adresi geçerli görünmüyor. Örnek: ad@eposta.com'
            : K.s.bakicilar.some(b => (b.eposta || '').toLowerCase() === ep) ? 'Bu kişi zaten sizi izliyor.'
            : K.s.davetler.some(x => x.id !== d.kod && (x.eposta || '').toLowerCase() === ep && x.bitis >= K.bugun()) ? 'Bu adrese zaten bekleyen bir davet var.'
            : K.s.cevrimdisi ? 'İnternet yok. Bağlantı gelince yeniden deneyin.' : '';
        if (hata) { d.hata = hata; K.sheetCiz(); odakla('ai-ep', true); return; }
        const inv = K.s.davetler.find(x => x.id === d.kod); if (inv) inv.eposta = ep;
        K.sheetKapat(true); K.yenile(); K.snack(`Davet ${ep} adresine gönderildi`, { sure: 5 });
    });
    K.eylem('ai-davet-iptal', async x => {
        const i = K.s.davetler.findIndex(d => d.id === x); if (i < 0) return;
        const d = K.s.davetler[i];
        const ok = await K.onay({ baslik: 'Davet iptal edilsin mi?', metin: `${d.id} kodu artık çalışmaz.${d.eposta ? ` ${d.eposta} adresine gönderilen davet de geçersiz olur.` : ''}`, evet: 'Evet, daveti iptal et', hayir: 'Vazgeç', yikici: true });
        if (!ok) return;
        const j = K.s.davetler.findIndex(y => y.id === x); if (j < 0) return;
        K.s.davetler.splice(j, 1); K.yenile();
        K.snack('Davet iptal edildi', { eylem: 'Geri al', sure: 10, fn: () => { K.s.davetler.splice(Math.min(j, K.s.davetler.length), 0, d); K.yenile(); K.snack('Davet geri alındı'); } });
    });

    /* --- Bakıcının izinleri ve kaldırma --- */
    const izinIcerik = id => {
        const b = K.s.bakicilar.find(x => x.id === id); if (!b) return '';
        const a = (k, ikon, ad, alt) => P.anahtar({ ikon, ad, alt, acik: !!b.izin[k], e: 'ai-izin-ac', x: `${id}|${k}` });
        return `<p>Seçtiğiniz anda uygulanır, ayrıca kaydetmeniz gerekmez.</p>${P.grup([
            a('uyari', 'zil', 'Doz uyarıları', 'Doz alınınca, atlanınca ya da işaretlenmeyince bildirim alır'),
            a('takvim', 'takvim', 'İlaç takvimi', 'Haftalık ilaç saatlerinizi ve planınızı görür'),
            a('gecmis', 'grafik', 'Geçmiş ve raporlar', 'Alınan ve atlanan dozların geçmişini görür'),
        ])}<p style="padding-top:12px;font-size:var(--y15)">Acil durum çağrıları bu ayardan bağımsız olarak her zaman ulaşır.</p>`;
    };
    K.eylem('ai-izin', id => {
        const b = K.s.bakicilar.find(x => x.id === id); if (!b) return;
        K.sheet({ baslik: `${ilkAd(b.ad)} neleri görebilir`, icerik: () => izinIcerik(id), alt: P.dugme('Erişimi kaldır', { tur: 'tehlike-cizgi', e: 'ai-kaldir', x: id }), dikey: true });
    });
    K.eylem('ai-izin-ac', x => { const [id, k] = x.split('|'); const b = K.s.bakicilar.find(y => y.id === id); if (!b) return; b.izin[k] = !b.izin[k]; K.yenile(); K.sheetCiz(); });
    K.eylem('ai-kaldir', async id => {
        const i = K.s.bakicilar.findIndex(x => x.id === id); if (i < 0) return;
        const b = K.s.bakicilar[i];
        const ok = await K.onay({ baslik: `${b.ad} kaldırılsın mı?`, metin: `${ilkAd(b.ad)} bundan sonra ilaç takibinizi göremez ve bildirim almaz. İstediğiniz zaman yeniden davet edebilirsiniz.`, evet: 'Evet, kaldır', hayir: 'Vazgeç', yikici: true });
        if (!ok) return;
        const j = K.s.bakicilar.findIndex(x => x.id === id); if (j < 0) return;
        K.s.bakicilar.splice(j, 1); K.yenile();
        K.snack(`${b.ad} kaldırıldı`, { eylem: 'Geri al', sure: 10, fn: () => { K.s.bakicilar.splice(Math.min(j, K.s.bakicilar.length), 0, b); K.yenile(); K.snack(`${ilkAd(b.ad)} yeniden eklendi`); } });
    });

    /* ====================================================================
       2. HASTANIN KUTUSU (hasta)
       ==================================================================== */
    const hastaBul = () => K.s.hastalar.find(x => x.id === (K.tepe().p || {}).id);
    function seciliGoz(h, gozler) {
        if (D.goz && D.gozHasta === h.id) { const g = gozler.find(x => x.id === D.goz); if (g && g.toplam) return g; }
        return gozler.find(x => x.durum === 'kacti' || x.durum === 'gecikti') || gozler.find(x => x.durum === 'bekliyor') || gozler.find(x => x.toplam) || null;
    }
    const dozSatir = d => `<div class="doz-ilac">${P.hap(d.ilac, 46)}<span class="orta" style="text-align:left"><span class="ad" style="display:block">${kac(d.ilac.ad)}${d.ilac.guc ? ' ' + kac(d.ilac.guc) : ''}</span><span class="alt-yazi" style="display:block">${d.saat}</span></span><span style="text-align:right;font-weight:700;font-size:var(--y15)">${d.durum === 'alindi' ? `Alındı${d.ref.t ? ' ' + d.ref.t : ''}${d.ref.isaret ? `<span class="ai-isaret">${kac(d.ref.isaret)} işaretledi</span>` : ''}` : d.durum === 'kacti' ? 'İşaretlenmedi' : d.durum === 'gecikti' ? 'Gecikti' : 'Bekliyor'}</span></div>`;

    function hastaDozAlani(h, g) {
        if (!g) return `<div class="doz-alani"><div class="kutu-sonuc"><div><h2>Bugün planlı doz yok</h2><p>${kac(ilkAd(h.ad))} için bugün listelenmiş ilaç bulunmuyor.</p></div></div></div>`;
        const acik = g.dozlar.filter(d => d.durum !== 'alindi'), gec = acik.some(gecmi);
        const saat = acik.length ? acik[0].saat : g.dozlar[0].saat;
        const fark = Math.floor(K.simdiDk()) - K.saatDk(saat);
        const zaman = acik.length ? (gec ? `<span class="goreli gec">${K.sureYaz(fark)} geçti</span>` : `<span class="goreli">${K.goreli(K.saatDk(saat))}</span>`) : `<span class="goreli">${g.ad} gözü tamam</span>`;
        return `<div class="doz-alani"><div class="ne-zaman"><span class="saat">${saat}</span>${zaman}</div>
            <div class="doz-listesi">${g.dozlar.map(dozSatir).join('')}</div>
            ${acik.length ? `<button class="aldim" data-e="ai-hatirlat">${P.ikon('mesaj', 28)}Hatırlat</button>` : ''}
            <div class="dugmeler" style="margin-top:10px"><button class="kutu-dugme" data-e="demo-dis" data-x="Telefon">${P.ikon('telefon', 20)}Ara</button>${acik.length ? `<button class="kutu-dugme" data-e="ai-isaretle">Aldı olarak işaretle</button>` : ''}</div>
            ${h.sonHatirlat ? `<p class="ai-bolge-not">Son hatırlatma ${h.sonHatirlat.saat}</p>` : ''}</div>`;
    }

    function hastaUyum(h) {
        if (!h.izin.gecmis) return `${P.bolum('Uyum ve geçmiş')}${P.grup(P.satir({ ikon: 'kilit', ad: 'Bu bölüm gizli', alt: `${ilkAd(h.ad)} geçmişini sizinle paylaşmıyor. Görmek için izinleri açmasını isteyebilirsiniz.` }))}`;
        const bugun = K.bugun();
        /* Demo: günlük durum yüzdeden türetilir; gerçek ürün günlük kayıttan okumalı */
        const gunler = Array.from({ length: 7 }, (_, i) => { const t = K.gunEkle(bugun, -(7 - i)); return { t, kacti: tohum(h.id + t) < ((100 - h.uyum) / 100) * 2.5 }; });
        const tam = gunler.filter(g => !g.kacti).length;
        return `${P.bolum('Uyum', 'Son 30 gün')}<div class="grup"><div class="satir-ek"><div style="display:flex;align-items:flex-end;gap:12px"><span class="sayi" style="font-size:calc(54px * min(var(--o),1.2));font-weight:700;line-height:1">%${h.uyum}</span><span style="padding-bottom:4px;font-weight:600">dozlarını işaretledi</span></div>
            <div class="ai-hafta" role="img" aria-label="Son 7 gün: ${gunler.map(g => `${K.GUNKISA[K.tarihten(g.t).getDay()]} ${g.kacti ? 'işaretlenmeyen doz var' : 'tamam'}`).join(', ')}">${gunler.map(g => `<span class="ai-hg">${P.goz(g.kacti ? 'kacti' : 'alindi', 30)}<span>${K.GUNKISA[K.tarihten(g.t).getDay()]}</span></span>`).join('')}</div>
            <p class="ikincil-yazi" style="margin-top:10px">${tam === 7 ? 'Son 7 gün boyunca bütün dozlar işaretlendi.' : `Son 7 günün ${tam} gününde bütün dozlar işaretlendi.`}</p></div></div>`;
    }

    K.ekran('hasta', {
        canli: true,
        ciz(p) {
            const h = K.s.hastalar.find(x => x.id === p.id);
            if (!h) return `${P.ust('Kişi bulunamadı')}${P.bos('Bu kişi artık listenizde yok', 'Takibi bırakmış olabilirsiniz.', P.dugme('Aile ekranına dön', { e: 'git', x: 'bakici' }))}`;
            hastaGuncel(h);
            const gorur = h.izin.takvim !== false, gozler = hastaGozler(h), g = seciliGoz(h, gozler);
            const ilaclar = {}; for (const d of h.dozlar) (ilaclar[d.ad] = ilaclar[d.ad] || { d, saatler: [] }).saatler.push(d.saat);
            return `${P.ust(h.ad, { alt: `${h.yakinlik}, ${h.son} güncellendi` })}
            ${K.s.cevrimdisi ? P.serit('bulutkapali', 'İnternet yok. Son bilinen durum gösteriliyor.', { tur: 'bilgi' }) : ''}
            ${gorur ? `<section class="ai-bolge kutu-zemin">${P.kutu(gozler, { secili: g && g.id, e: 'ai-goz', kapanan: K.kapanan })}${hastaDozAlani(h, g)}</section>`
                : `${P.serit('kilit', `${h.ad} doz planını sizinle paylaşmıyor. Bugünkü dozları görebilmek için izinleri açmasını isteyebilirsiniz.`, { tur: 'bilgi' })}<div class="ic">${P.dugme('Ara', { tur: 'ikincil', e: 'demo-dis', x: 'Telefon', ikon: 'telefon', sinif: 'tam' })}</div>`}
            ${hastaUyum(h)}
            ${gorur ? `${P.bolum('İlaçları', `${Object.keys(ilaclar).length} ilaç`)}${P.grup(Object.values(ilaclar).map(o => P.satir({ on: P.hapKutu(o.d, 44), ad: `${o.d.ad}${o.d.guc ? ' ' + o.d.guc : ''}`, alt: `Saat ${o.saatler.sort().join(', ')}` })))}` : ''}
            <div style="height:14px"></div>${P.grup(P.satir({ ikon: 'cikis', ad: 'Takibi bırak', alt: `${ilkAd(h.ad)} bilgilerini artık görmezsiniz`, tehlike: true, e: 'ai-ayril', ok: false }))}`;
        },
        kapandi() { D.goz = null; D.gozHasta = null; },
    });
    K.eylem('ai-goz', x => { const h = hastaBul(); if (!h) return; D.goz = x; D.gozHasta = h.id; K.ciz(); });

    K.eylem('ai-ayril', async () => {
        const h = hastaBul(); if (!h) return;
        const ok = await K.onay({ baslik: `${h.ad} takibi bırakılsın mı?`, metin: `Kutusunu ve dozlarını artık görmezsiniz. Yeniden takip için yeni bir davet kodu gerekir.`, evet: 'Evet, takibi bırak', hayir: 'Vazgeç', yikici: true });
        if (!ok) return;
        const i = K.s.hastalar.findIndex(x => x.id === h.id); if (i < 0) return;
        K.s.hastalar.splice(i, 1);
        if (K.yigin.length > 1) K.geri(); else K.degistir('bakici');
        K.yenile();
        K.snack(`${h.ad} takibi bırakıldı`, { eylem: 'Geri al', sure: 10, fn: () => { K.s.hastalar.splice(Math.min(i, K.s.hastalar.length), 0, h); K.yenile(); K.snack(`${ilkAd(h.ad)} yeniden takip ediliyor`); } });
    });

    /* --- Aldı olarak işaretle --- */
    K.eylem('ai-isaretle', async () => {
        const h = hastaBul(); if (!h) return;
        const g = seciliGoz(h, hastaGozler(h)); if (!g) return;
        const acik = g.dozlar.filter(d => d.durum !== 'alindi'); if (!acik.length) return;
        const ben = ilkAd(K.s.kullanici.ad) || 'Siz';
        const ok = await K.onay({ baslik: `${ilkAd(h.ad)} aldı olarak işaretlensin mi?`, metin: `${birlestir(acik.map(d => d.ilac.ad))} (${acik[0].saat}) alındı olarak kaydedilir. Yalnız ${ilkAd(h.ad)} dozu gerçekten aldıysa işaretleyin. Kayıtta "${ben} işaretledi" yazar.`, evet: 'Evet, aldı olarak işaretle', hayir: 'Vazgeç' });
        if (!ok) return;
        const hh = K.s.hastalar.find(x => x.id === h.id); if (!hh) return;
        const secilen = acik.map(a => a.ref);
        const onceki = secilen.map(d => ({ d, durum: d.durum, t: d.t, isaret: d.isaret, son: hh.son }));
        const an = K.saatYaz(K.simdi());
        secilen.forEach(d => { d.durum = 'alindi'; d.t = an; d.isaret = ben; });
        hh.son = 'az önce';
        if (hastaGozler(hh).find(x => x.id === g.id).durum === 'alindi') K.kapanan.add(g.id);
        K.yenile();
        K.snack(`${birlestir(secilen.map(d => d.ad))} alındı olarak işaretlendi`, { eylem: 'Geri al', sure: 10, fn: () => { onceki.forEach(o => { o.d.durum = o.durum; o.d.t = o.t; o.d.isaret = o.isaret; }); hh.son = onceki[0].son; hastaGuncel(hh); K.yenile(); K.snack('İşaret geri alındı. Doz yeniden bekliyor.'); } });
    });

    /* --- Hatırlat --- */
    const HM = (ilac, saat) => [`Lütfen ${ilac} (${saat}) ilacınızı almayı unutmayın.`, 'İlacınızı aldınız mı? Lütfen uygulamadan işaretleyin.', 'İlacınızı almayı unutmayın.'];
    const hmMetin = () => D.hm.ozel.trim() || HM(D.hmB.ilac, D.hmB.saat)[D.hm.sec];
    const hmIcerik = () => {
        const d = D.hm, B = D.hmB;
        if (d.durum === 'iletildi') return `<div class="ai-sonuc">${P.goz('alindi', 56)}<h3>Hatırlatma iletildi</h3><p>Telefona gönderildi: ${kac(ilkAd(B.ad))}. Tam ekran olarak açılır.</p><p class="ai-alinti">“${kac(d.gonderilen)}”</p></div>`;
        if (d.durum === 'hata') return `<div style="padding-top:6px">${P.serit('bulutkapali', 'İnternet yok, hatırlatma gönderilemedi. Bağlantı gelince yeniden deneyin.')}</div>`;
        return `<p>${kac(B.ad)}: ${kac(B.ilac)}, saat ${B.saat}</p>${P.secenekler(HM(B.ilac, B.saat).map((m, i) => [i, m]), d.ozel.trim() ? -1 : d.sec, 'ai-hm-sec')}<div class="ic" style="padding-top:16px">${P.alan('Ya da kendi mesajınız', 'ai-hm-ozel', d.ozel, { g: 'ai-hm-g', enCok: 120, yer: 'Örn: İlacınızı içtiniz mi?' })}</div>`;
    };
    const hmAlt = () => {
        const d = D.hm;
        if (d.durum === 'iletildi') return P.dugme('Tamam', { e: 'sheet-kapat' });
        if (d.durum === 'hata') return `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Yeniden dene', { e: 'ai-hm-gonder' })}`;
        return P.dugme(d.durum === 'gidiyor' ? 'Gönderiliyor' : 'Hatırlatmayı gönder', { e: 'ai-hm-gonder', kapali: d.durum === 'gidiyor', ikon: 'mesaj' });
    };
    K.eylem('ai-hatirlat', () => {
        const h = hastaBul(); if (!h) return;
        const g = seciliGoz(h, hastaGozler(h)); const acik = g ? g.dozlar.filter(d => d.durum !== 'alindi') : []; if (!acik.length) return;
        D.hmB = { hid: h.id, ad: h.ad, ilac: birlestir(acik.map(d => d.ilac.ad)), saat: acik[0].saat };
        D.hm = { sec: 0, ozel: '', durum: 'yaz' };
        K.sheet({ baslik: 'Hatırlatma gönder', icerik: hmIcerik, alt: hmAlt });
    });
    K.eylem('ai-hm-sec', x => { D.hm.sec = +x; D.hm.ozel = ''; K.sheetCiz(); });
    K.eylem('ai-hm-g', v => { const d = D.hm; const once = !!d.ozel.trim(); d.ozel = v; if (once !== !!v.trim()) { K.sheetCiz(); odakla('ai-hm-ozel', true); } });
    K.eylem('ai-hm-gonder', () => {
        const d = D.hm, B = D.hmB; if (!d || d.durum === 'gidiyor') return;
        d.durum = 'gidiyor'; d.gonderilen = hmMetin(); K.sheetCiz(); K.titret(20);
        const sh = K._sheet;
        setTimeout(() => {
            const ok = !K.s.cevrimdisi, h = K.s.hastalar.find(x => x.id === B.hid);
            if (ok && h) { h.sonHatirlat = { saat: K.saatYaz(K.simdi()), metin: d.gonderilen }; K.kaydet(); }
            d.durum = ok ? 'iletildi' : 'hata';
            if (K._sheet === sh) K.sheetCiz(); else K.snack(ok ? 'Hatırlatma iletildi' : 'Hatırlatma gönderilemedi, internet yok.');
            K.ciz();
        }, 1200);
    });

    /* ====================================================================
       3. DAVET KABUL (davet)
       ==================================================================== */
    const ORNEK = {
        KALP24: { ad: 'Ayten Çelik', yakinlik: 'Teyzem', tel: '0555 000 00 04', uyum: 88, izin: { uyari: true, takvim: true, gecmis: true }, dozlar: [['Euthyrox', '50 mcg', 'tablet', 'Beyaz', '07:30'], ['Beloc Zok', '50 mg', 'tablet', 'Krem', '08:00'], ['Coraspin', '100 mg', 'tablet', 'Pembe', '14:00'], ['Ator', '20 mg', 'oval', 'Sarı', '21:30']] },
        ILAC72: { ad: 'Mehmet Arslan', yakinlik: 'Amcam', tel: '0555 000 00 05', uyum: 94, izin: { uyari: true, takvim: true, gecmis: false }, dozlar: [['Glifor', '1000 mg', 'oval', 'Beyaz', '08:00'], ['Majezik', '100 mg', 'tablet', 'Mavi', '13:30'], ['Glifor', '1000 mg', 'oval', 'Beyaz', '20:00']] },
    };
    const SURESI_DOLMUS = ['ESKI99'];
    function davetBul(kod) {
        if (K.s.davetler.some(d => d.id === kod)) return { hata: 'Bu kod size ait. Yakınınızın size verdiği kodu girin.' };
        if (SURESI_DOLMUS.includes(kod)) return { hata: 'Bu davetin süresi dolmuş. Yakınınızdan yeni bir kod isteyin.' };
        const o = ORNEK[kod];
        if (!o) return { hata: 'Davet kodu bulunamadı. Kullanılmış ya da süresi dolmuş olabilir, kodu kontrol edin.' };
        if (K.s.hastalar.some(h => h.ad === o.ad)) return { hata: `${o.ad} zaten takip ettikleriniz arasında.` };
        return { kisi: o };
    }
    function kabulEt() {
        const o = D.onizleme; if (!o) return;
        const id = 'h' + Date.now().toString(36), an = K.simdiDk();
        const dozlar = o.dozlar.map(([ad, guc, form, renkAd, saat]) => { const [renk, renk2] = K.HAPRENK.find(x => x[2] === renkAd); const gec = K.saatDk(saat) < an - 5; return { ad, guc, form, renk, renk2, adet: 1, saat, durum: gec ? 'alindi' : 'bekliyor', t: gec ? K.dkSaat(K.saatDk(saat) + 3) : null }; });
        K.s.hastalar.push({ id, ad: o.ad, yakinlik: o.yakinlik, bas: bas(o.ad), tel: o.tel, uyum: o.uyum, son: 'az önce', izin: { ...o.izin }, dozlar, gun: K.bugun() });
        K.olay('bakici', `${o.ad} takibine katıldınız`, 'Bugünkü kutusunu artık görebilirsiniz.');
        D.kod = ''; D.kodHata = ''; D.onizleme = null; D.sekme = 'takip'; K.kaydet();
        K.degistir('hasta', { id });
        K.snack(`${o.ad} takip ettiklerinize eklendi`);
    }
    K.ekran('davet', {
        altli: true,
        ciz(p) {
            if (p && p.kod && D.kodTohum !== p.kod) { D.kodTohum = p.kod; D.kod = String(p.kod).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); D.kodHata = ''; D.onizleme = null; }
            const o = D.onizleme, izinSatir = (k, ad, var_, yok) => P.satir({ on: P.goz(o.izin[k] ? 'alindi' : 'bos', 28), ad, alt: o.izin[k] ? var_ : yok });
            return `${P.ust('Daveti kabul et', { alt: 'Bir yakınınızın ilaç takibine katılın' })}
            ${K.s.kullanici.misafir ? P.serit('uyari', 'Takibe katılmak için giriş yapmanız gerekir.', { e: 'ai-giris', dugme: 'Giriş yap' }) : ''}
            ${K.s.cevrimdisi ? P.serit('bulutkapali', 'İnternet yok. Kodu doğrulamak için bağlantı gerekir.', { tur: 'bilgi' }) : ''}
            <div class="ic">${P.alan('Davet kodu', 'ai-kod', D.kod, { g: 'ai-kod-g', enter: 'ai-dv-ana', enCok: 12, yer: 'Örnek: 53DD4F', hata: D.kodHata })}
            ${P.dugme('QR kodu tara', { tur: 'ikincil', e: 'ai-dv-qr', ikon: 'qr', sinif: 'tam' })}
            ${o ? '' : '<p class="ikincil-yazi" style="margin-top:14px">Kod yakınınızın uygulamasında Aile bölümünde görünür ve 7 gün geçerlidir. Denemek için KALP24 ya da ILAC72 yazın.</p>'}</div>
            ${o ? `${P.bolum('Davet eden')}${P.grup(P.satir({ on: P.avatar(o.ad, 48), ad: o.ad, alt: `${o.yakinlik}, sizi takibe davet ediyor` }))}
            ${P.bolum('Neleri göreceksiniz')}${P.grup([
                izinSatir('uyari', 'Doz uyarıları', 'Doz alınınca, atlanınca ya da işaretlenmeyince bildirim gelir', 'Doz bildirimi gelmez'),
                izinSatir('takvim', 'İlaç takvimi', 'Bugünkü ve haftalık ilaç saatleri', 'İlaç saatlerini göremezsiniz'),
                izinSatir('gecmis', 'Geçmiş ve uyum', 'Alınan ve atlanan dozların geçmişi', 'Geçmişi göremezsiniz'),
                P.satir({ on: '<span style="width:28px;display:grid;place-items:center;flex:none">' + P.ikon('siren') + '</span>', ad: 'Acil durum çağrıları', alt: 'Her zaman size de ulaşır' }),
            ])}<p class="ikincil-yazi" style="padding:12px 20px 0">İstediğiniz zaman takipten ayrılabilirsiniz.</p>` : ''}`;
        },
        alt() { return D.onizleme ? P.dugme('Takibe katıl', { e: 'ai-dv-ana', ikon: 'tik' }) : P.dugme(D.kodYuk ? 'Kontrol ediliyor' : 'Kodu kontrol et', { e: 'ai-dv-ana', kapali: D.kod.length < 6 || D.kodYuk }); },
        kapandi() { D.kod = ''; D.kodTohum = null; D.kodHata = ''; D.onizleme = null; D.kodYuk = false; },
    });
    K.eylem('ai-kod-g', (v, el) => {
        const t = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        if (t !== v) el.value = t;
        D.kod = t; D.kodHata = ''; D.onizleme = null; K.ciz();
    });
    K.eylem('ai-dv-ana', () => {
        if (D.onizleme) return kabulEt();
        if (D.kodYuk) return;
        if (D.kod.length < 6) { D.kodHata = 'Davet kodu en az 6 karakter olmalı.'; K.ciz(); return; }
        if (K.s.kullanici.misafir) return girisGerek('Aile takibine katılmak için giriş yapmanız gerekir. Takip bilgileri bulut üzerinden eşitlenir.');
        if (K.s.cevrimdisi) { D.kodHata = 'İnternet yok. Kodu doğrulamak için bağlanmanız gerekir.'; K.ciz(); return; }
        const kod = D.kod; D.kodYuk = true; D.kodHata = ''; K.ciz();
        setTimeout(() => {
            D.kodYuk = false;
            if (D.kod === kod) { const r = davetBul(kod); if (r.hata) D.kodHata = r.hata; else D.onizleme = r.kisi; }
            if (K.tepe().ad === 'davet') K.ciz();
        }, 700);
    });
    const qrIcerik = () => (K.s.izin.kamera ? `<div class="ai-vf" role="img" aria-label="Kamera görüntüsü"><i></i><i></i><i></i><i></i><b></b>${P.ikon('qr', 64)}</div><p style="text-align:center">QR kodu çerçeveye getirin. Kod okununca bu pencere kapanır.</p>` : '<p>QR kodu okumak için kameranıza erişmemiz gerekir. Görüntü kaydedilmez ve telefonunuzdan çıkmaz.</p>');
    const qrAlt = () => `${K.s.izin.kamera ? '' : P.dugme('Kameraya izin ver', { e: 'ai-qr-izin', ikon: 'kamera' })}${P.dugme('Kodu elle gireceğim', { tur: 'ikincil', e: 'sheet-kapat' })}`;
    function qrBaslat() {
        const sh = K._sheet; clearTimeout(D.qrZ);
        D.qrZ = setTimeout(() => { if (K._sheet !== sh) return; K.sheetKapat(true); D.kod = 'KALP24'; D.kodHata = ''; D.onizleme = null; K.ciz(); K.eylemler['ai-dv-ana'](); }, 2600);
    }
    K.eylem('ai-dv-qr', () => {
        if (K.s.kullanici.misafir) return girisGerek('Aile takibine katılmak için giriş yapmanız gerekir. Takip bilgileri bulut üzerinden eşitlenir.');
        K.sheet({ baslik: 'QR kodu tara', icerik: qrIcerik, alt: qrAlt, dikey: true, kapandi: () => clearTimeout(D.qrZ) });
        if (K.s.izin.kamera) qrBaslat();
    });
    K.eylem('ai-qr-izin', () => { K.s.izin.kamera = true; K.kaydet(); K.sheetCiz(); qrBaslat(); });

    /* ====================================================================
       4. ECZANE VE REÇETELER (eczane)
       ==================================================================== */
    const ILLER = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Kocaeli', 'Adana', 'Konya'];
    const ILCELER = { İstanbul: ['Kadıköy', 'Üsküdar', 'Beşiktaş', 'Bakırköy', 'Şişli', 'Ümraniye'], Ankara: ['Çankaya', 'Keçiören', 'Yenimahalle', 'Mamak'], İzmir: ['Konak', 'Bornova', 'Karşıyaka', 'Buca'], Bursa: ['Nilüfer', 'Osmangazi', 'Yıldırım'], Antalya: ['Muratpaşa', 'Konyaaltı', 'Kepez'], Kocaeli: ['İzmit', 'Gebze', 'Darıca'], Adana: ['Seyhan', 'Çukurova', 'Yüreğir'], Konya: ['Selçuklu', 'Meram', 'Karatay'] };

    function eczaneIcerik() {
        const azalan = K.s.ilaclar.filter(K.stokAz);
        const konum = K.s.izin.konum
            ? P.grup(P.satir({ ikon: 'konum', ad: 'Konumunuz', alt: 'Konum izni açık. Kadıköy, İstanbul', sag: P.ikon('yenile', 20), e: 'ai-konum-yenile', ok: false }))
            : P.serit('konum', 'Konum kullanılmıyor.', { tur: 'bilgi', e: 'ai-konum-sor', dugme: 'Konum izni ver' });
        return `${P.serit('bilgi', 'Nöbetçi listesi her gün değişir. Yanlış eczaneye yönlendirmemek için liste göstermiyoruz; güncel eczaneleri haritada arayın.', { tur: 'bilgi' })}
        ${P.bolum('Aranacak yer', '', 'Harita araması konumunuzu ya da seçtiğiniz il ve ilçeyi kullanır.')}
        ${konum}
        ${P.grup([
            P.satir({ ikon: 'konum', ad: 'İl', alt: D.il || 'Seçilmedi', e: 'ai-il' }),
            D.il ? P.satir({ ikon: 'konum', ad: 'İlçe', alt: D.ilce || 'Tüm ilçeler', e: 'ai-ilce' }) : P.satir({ ikon: 'konum', ad: 'İlçe', alt: 'Önce il seçin' }),
        ])}
        ${P.bolum('Eczanede göstermek için', azalan.length ? `${azalan.length} ilaç` : '', 'Azalan ilaçlarınız. Eczacıya göstererek sorabilirsiniz.')}
        ${azalan.length
            ? `${P.grup(azalan.map(i => P.satir({ on: P.hapKutu(i, 44), ad: `${i.ad}${i.guc ? ' ' + i.guc : ''}`, alt: P.stokYazi(i), e: 'git', x: 'ilac', p: { id: i.id } })))}<div class="ic" style="padding-top:12px">${P.dugme('Listeyi eczacıya göster', { tur: 'ikincil', e: 'ai-liste', ikon: 'belge', sinif: 'tam' })}</div>`
            : P.grup(P.satir({ ikon: 'tik', ad: 'Azalan ilacınız yok', alt: 'İlaçlarınızın stoğu şimdilik yeterli görünüyor.' }))}`;
    }
    function receteIcerik() {
        const l = K.s.receteler.slice().sort((a, b) => (a.bitis < b.bitis ? -1 : 1));
        if (!l.length) return P.bos('Henüz reçete yok', 'Reçetenizi ekleyin, bitiş tarihinden önce hatırlatalım.');
        return `${P.bolum('Reçeteleriniz', `${l.length} reçete`, 'Bitişinden 3 gün ve 1 gün önce hatırlatırız.')}${P.grup(l.map(r => P.satir({ on: `<span class="ai-ik">${P.ikon('belge', 22)}</span>`, ad: r.ad, alt: `${kac(r.doktor || 'Doktor yazılmamış')}<br>${kac((r.ilaclar || []).join(', ') || 'İlaç seçilmemiş')}`, altHtml: true, sag: P.durumEtiketi(gunFark(r.bitis) <= 7 ? 'gecikti' : 'bekliyor', kalanYazi(r.bitis)), e: 'ai-rc', x: r.id, ok: false })))}`;
    }
    K.ekran('eczane', {
        altli: true,
        ciz() {
            return `${P.ust('Eczane', { alt: D.ez === 'eczane' ? 'Nöbetçi eczaneyi haritada arayın' : 'Reçetelerinizin bitiş tarihini takip edin' })}${P.segment([['eczane', 'Nöbetçi eczane'], ['recete', 'Reçetelerim']], D.ez, 'ai-ez-sekme', 'Eczane bölümü')}${D.ez === 'eczane' ? eczaneIcerik() : receteIcerik()}`;
        },
        alt() { return D.ez === 'recete' ? P.dugme('Reçete ekle', { e: 'ai-rc-yeni', ikon: 'arti' }) : P.dugme('Haritada nöbetçi eczane ara', { e: 'demo-dis', x: 'Haritalar', ikon: 'konum' }); },
    });
    K.eylem('ai-ez-sekme', x => { D.ez = x; K.ciz(); });
    K.eylem('ai-eczane-git', () => { K.sheetKapat(true); D.ez = 'eczane'; K.ciz(); });

    /* --- Konum izni --- */
    K.eylem('ai-konum-sor', () => K.sheet({ baslik: 'Konumunuza erişilsin mi?', icerik: '<p>Yakınınızdaki eczaneyi haritada aramak için konumunuz kullanılır. Konumunuz kaydedilmez ve kimseyle paylaşılmaz. İsterseniz il ve ilçeyi elle de seçebilirsiniz.</p>', dikey: true, alt: `${P.dugme('Uygulamayı kullanırken izin ver', { e: 'ai-konum-ver', ikon: 'konum' })}${P.dugme('Şimdi değil', { tur: 'ikincil', e: 'ai-konum-red' })}` }));
    K.eylem('ai-konum-ver', () => { K.s.izin.konum = true; D.il = 'İstanbul'; D.ilce = 'Kadıköy'; K.sheetKapat(true); K.yenile(); K.snack('Konumunuz bulundu: Kadıköy, İstanbul'); });
    K.eylem('ai-konum-red', () => { K.sheetKapat(true); K.snack('Konum izni verilmedi. İl ve ilçeyi elle seçebilirsiniz.'); });
    K.eylem('ai-konum-yenile', () => { D.il = 'İstanbul'; D.ilce = 'Kadıköy'; K.ciz(); K.snack('Konum yenilendi: Kadıköy, İstanbul'); });

    /* --- İl ve ilçe: seçim dokununca uygulanır --- */
    K.eylem('ai-il', () => K.sheet({ baslik: 'İl seçin', icerik: () => P.secenekler([['', 'Seçmeden ara'], ...ILLER.map(i => [i, i])], D.il, 'ai-il-sec') }));
    K.eylem('ai-il-sec', x => { if (x !== D.il) { D.il = x; D.ilce = ''; } K.sheetKapat(); K.ciz(); });
    K.eylem('ai-ilce', () => K.sheet({ baslik: `${D.il} ilçeleri`, icerik: () => P.secenekler([['', 'Tüm ilçeler'], ...(ILCELER[D.il] || []).map(i => [i, i])], D.ilce, 'ai-ilce-sec') }));
    K.eylem('ai-ilce-sec', x => { D.ilce = x; K.sheetKapat(); K.ciz(); });

    /* --- Eczanede göstermek için büyük liste --- */
    K.eylem('ai-liste', () => {
        const azalan = K.s.ilaclar.filter(K.stokAz);
        K.sheet({
            baslik: 'Eczacıya gösterin',
            icerik: `<p>${K.s.kullanici.ad ? `${kac(K.s.kullanici.ad)}, ` : ''}${kac(K.tarihYaz(K.bugun(), false))}. ${azalan.length === 1 ? 'Azalan ilacım' : 'Azalan ilaçlarım'}:</p>${azalan.map(i => `<div class="ai-liste-oge">${P.hapKutu(i, 56)}<div><b>${kac(i.ad)}${i.guc ? ' ' + kac(i.guc) : ''}</b><span class="ikincil-yazi">${kac(P.stokYazi(i))}</span></div></div>`).join('')}`,
            alt: P.dugme('Kapat', { e: 'sheet-kapat' }),
        });
    });

    /* --- Reçeteler --- */
    K.eylem('ai-rc', id => {
        const r = K.s.receteler.find(x => x.id === id); if (!r) return;
        K.sheet({
            baslik: r.ad,
            icerik: () => `<div class="ic" style="padding-bottom:6px"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">${P.durumEtiketi(gunFark(r.bitis) <= 7 ? 'gecikti' : 'bekliyor', kalanYazi(r.bitis))}<span class="ikincil-yazi">${kac(K.tarihYaz(r.bitis, false))} tarihinde biter</span></div>${r.doktor ? `<p class="ikincil-yazi" style="margin-top:8px">${kac(r.doktor)}</p>` : ''}</div>
                ${(r.ilaclar || []).length ? `${P.bolum('Reçetedeki ilaçlar')}${P.grup(r.ilaclar.map(ad => { const i = K.s.ilaclar.find(x => x.ad === ad); return P.satir({ on: i ? P.hapKutu(i, 44) : `<span class="ai-ik">${P.ikon('hap', 22)}</span>`, ad, alt: i ? P.stokYazi(i) : '' }); }))}` : ''}
                <div style="height:12px"></div>${P.grup([
                    P.satir({ ikon: 'eczane', ad: 'Nöbetçi eczaneden al', alt: 'Eczane sekmesine geçer', e: 'ai-eczane-git' }),
                    P.satir({ ikon: 'kalem', ad: 'Reçeteyi düzenle', e: 'ai-rc-duzenle', x: id }),
                    P.satir({ ikon: 'cop', ad: 'Reçeteyi sil', alt: 'Önce onay istenir', tehlike: true, e: 'ai-rc-sil', x: id, ok: false }),
                ])}`,
        });
    });
    const rcIcerik = () => {
        const F = D.rc, dk = gunFark(F.bitis);
        return `<div class="ic">${P.alan('Reçete adı', 'ai-rc-ad', F.ad, { g: 'ai-rc-ad-g', yer: 'Örn: Kalp ve tansiyon ilaçları', hata: F.hata.ad })}${P.alan('Doktor (isteğe bağlı)', 'ai-rc-dr', F.doktor, { g: 'ai-rc-dr-g', yer: 'Örn: Dr. Selin Aksoy' })}${P.alan('Bitiş tarihi', 'ai-rc-bit', F.bitis, { g: 'ai-rc-bit-g', tur: 'date', hata: F.hata.bitis })}
            <p class="ai-etiket" style="padding:0 0 8px">Hızlı süre, bugünden başlayarak</p>${P.cipler([[30, '30 gün'], [90, '90 gün'], [180, '180 gün']], [30, 90, 180].includes(dk) ? dk : null, 'ai-rc-sure', { ad: 'Hızlı süre' })}</div>
            ${K.s.ilaclar.length ? `<div class="ai-etiket" style="padding-top:18px">Reçetedeki ilaçlar</div>${P.secenekler(K.s.ilaclar.map(i => [i.ad, i.ad, i.guc]), F.ilaclar, 'ai-rc-ilac', { coklu: true })}<div style="height:8px"></div>` : ''}`;
    };
    function rcFormu(r) {
        D.rc = r ? { id: r.id, ad: r.ad, doktor: r.doktor || '', bitis: r.bitis, ilaclar: [...(r.ilaclar || [])], hata: {} } : { id: null, ad: '', doktor: '', bitis: K.gunEkle(K.bugun(), 30), ilaclar: [], hata: {} };
        K.sheet({ baslik: r ? 'Reçeteyi düzenle' : 'Yeni reçete', icerik: rcIcerik, alt: `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Reçeteyi kaydet', { e: 'ai-rc-kaydet' })}` });
    }
    const rcYaz = (alan, hataAnahtar, id) => v => { const F = D.rc; F[alan] = v; if (F.hata[hataAnahtar]) { delete F.hata[hataAnahtar]; K.sheetCiz(); odakla(id, true); } };
    K.eylem({
        'ai-rc-yeni': () => rcFormu(null),
        'ai-rc-duzenle': id => rcFormu(K.s.receteler.find(x => x.id === id)),
        'ai-rc-ad-g': rcYaz('ad', 'ad', 'ai-rc-ad'),
        'ai-rc-dr-g': v => { D.rc.doktor = v; },
        'ai-rc-bit-g': rcYaz('bitis', 'bitis', 'ai-rc-bit'),
        'ai-rc-sure': x => { D.rc.bitis = K.gunEkle(K.bugun(), +x); delete D.rc.hata.bitis; K.sheetCiz(); },
        'ai-rc-ilac': x => { const l = D.rc.ilaclar, i = l.indexOf(x); if (i < 0) l.push(x); else l.splice(i, 1); K.sheetCiz(); },
    });
    K.eylem('ai-rc-kaydet', () => {
        const F = D.rc, hata = {};
        if (!F.ad.trim()) hata.ad = 'Reçeteye bir ad verin.';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(F.bitis || '') || isNaN(K.tarihten(F.bitis).getTime())) hata.bitis = 'Bitiş tarihini seçin.';
        F.hata = hata;
        if (Object.keys(hata).length) { K.sheetCiz(); return; }
        const kayit = { id: F.id || 'r' + Date.now().toString(36), ad: F.ad.trim(), doktor: F.doktor.trim(), bitis: F.bitis, ilaclar: [...F.ilaclar] };
        const i = K.s.receteler.findIndex(x => x.id === F.id);
        if (i > -1) K.s.receteler[i] = kayit; else K.s.receteler.push(kayit);
        D.ez = 'recete'; K.sheetKapat(true); K.yenile();
        K.snack(gunFark(kayit.bitis) > 0 ? 'Reçete kaydedildi. Bitişinden 3 gün ve 1 gün önce hatırlatırız.' : 'Reçete kaydedildi.', { sure: 5 });
    });
    K.eylem('ai-rc-sil', async id => {
        const i = K.s.receteler.findIndex(x => x.id === id); if (i < 0) return;
        const r = K.s.receteler[i];
        const ok = await K.onay({ baslik: 'Reçete silinsin mi?', metin: `${r.ad} ve bitiş hatırlatmaları silinir.`, evet: 'Evet, sil', hayir: 'Vazgeç', yikici: true });
        if (!ok) return;
        const j = K.s.receteler.findIndex(x => x.id === id); if (j < 0) return;
        K.s.receteler.splice(j, 1); K.yenile();
        K.snack('Reçete silindi', { eylem: 'Geri al', sure: 10, fn: () => { K.s.receteler.splice(Math.min(j, K.s.receteler.length), 0, r); K.yenile(); K.snack('Reçete geri alındı'); } });
    });

    /* ====================================================================
       5. BİLDİRİM MERKEZİ (bildirimler)
       ==================================================================== */
    const alarmSorunu = () => { const iz = K.s.izin; return !iz.bildirim ? 'Bildirim izni kapalı. Alarm çalmaz.' : !iz.alarm ? 'Tam zamanında alarm izni kapalı. Alarm geç çalabilir.' : !iz.pil ? 'Pil kısıtlaması açık. Alarm gecikebilir.' : !iz.tamEkran ? 'Tam ekran izni kapalı. Alarm yalnız bildirim olarak gelir.' : !K.s.ayar.tamEkran ? 'Tam ekran alarm ayarı kapalı. Alarm yalnız bildirim olarak gelir.' : ''; };
    const ikonKutu = ad => `<span class="ai-ik" style="width:34px;height:34px">${P.ikon(ad, 20)}</span>`;
    const bildirimIkon = tur => ({ alindi: P.goz('alindi', 34), atlandi: P.goz('atlandi', 34), ertelendi: P.goz('ertelendi', 34), kacti: P.goz('kacti', 34), stok: ikonKutu('hap'), bakici: ikonKutu('kisiler'), sos: ikonKutu('siren') })[tur] || ikonKutu('zil');
    const bildirimSatir = b => P.satir({ on: bildirimIkon(b.tur), ad: b.baslik, alt: b.metin, sag: `${D.yeni.has(b.id) ? '<span class="etiket simdi">Yeni</span>' : ''}<span class="sayi">${K.saatYaz(new Date(b.t))}</span>`, e: 'ai-bd-ac', x: b.id, ok: false });
    function gecmisHtml() {
        const l = K.s.bildirimler.slice().sort((a, b) => (a.t < b.t ? 1 : -1));
        if (!l.length) return P.bos('Henüz bildirim yok', 'Aldığınız, atladığınız ve ertelediğiniz dozlar ile yakınlarınızdan gelen haberler burada listelenir.');
        const bugun = K.bugun(), dun = K.gunEkle(bugun, -1), gruplar = [];
        for (const b of l) { const g = K.gunAnahtari(new Date(b.t)); let x = gruplar[gruplar.length - 1]; if (!x || x.g !== g) gruplar.push((x = { g, l: [] })); x.l.push(b); }
        return gruplar.map(x => P.bolum(x.g === bugun ? 'Bugün' : x.g === dun ? 'Dün' : K.tarihYaz(x.g)) + P.grup(x.l.map(bildirimSatir))).join('');
    }
    function siradakiHtml() {
        const bugun = K.bugun(), yarin = K.gunEkle(bugun, 1);
        /* K.siradaki ile aynı koşul: açık ve kaçmamış (geciken dahil), dünden kalan ertelenmişler dahil */
        const bug = [...K.dundenKalan(), ...K.dozlar(bugun)].filter(d => K.acikMi(d) && d.durum !== 'kacti').sort((a, b) => K.hedefDk(a) - K.hedefDk(b));
        const yar = K.dozlar(yarin);
        const satir = (d, gun) => { const dk = gun ? K.saatDk(d.saat) : K.hedefDk(d), not = d.tarih < K.bugun() ? `Dünden kalan, planlanan saat ${d.saat}` : d.durum === 'ertelendi' ? `Ertelendi, planlanan saat ${d.saat}` : altSatir(d); return P.satir({ on: `<span class="ai-saat">${K.dkSaat(dk)}</span>`, ad: d.ilac.ad, alt: `${kac(not)}${gun ? '' : `<br>${kac(K.goreli(dk))}`}`, altHtml: true, e: 'doz', x: d.k, ok: false }); };
        return `${P.bolum('Bugün', bug.length ? `${bug.length} alarm` : '')}${bug.length ? P.grup(bug.map(d => satir(d, false))) : P.grup(P.satir({ ikon: 'tik', ad: 'Bugün için başka alarm kalmadı', alt: 'Alınan, atlanan ve kaçan dozlar burada listelenmez.' }))}
        ${P.bolum('Yarın', yar.length ? `${yar.length} alarm` : '')}${yar.length ? P.grup(yar.map(d => satir(d, true))) : P.grup(P.satir({ ikon: 'takvim', ad: 'Yarın için planlı doz yok' }))}`;
    }
    K.ekran('bildirimler', {
        canli: true,
        ciz() {
            for (const b of K.s.bildirimler) if (!b.okundu) { D.yeni.add(b.id); b.okundu = true; }
            const sorun = alarmSorunu();
            return `${P.ust('Bildirimler', { alt: 'Alarm sağlığı ve bildirim geçmişi', sag: D.bd === 'gecmis' && K.s.bildirimler.length ? P.ikonDugme('cop', 'Geçmişi temizle', { e: 'ai-temizle' }) : '' })}
            ${sorun ? P.serit('uyari', sorun, { e: 'git', x: 'izinler', dugme: 'Düzelt' }) : P.grup(P.satir({ ikon: 'zil', ad: 'Test alarmı', alt: 'Alarmın çaldığını şimdi deneyin', e: 'git', x: 'izinler' }))}
            ${P.segment([['gecmis', 'Geçmiş'], ['siradaki', 'Sıradaki alarmlar']], D.bd, 'ai-bd-sekme', 'Bildirim görünümü')}
            ${D.bd === 'gecmis' ? gecmisHtml() : siradakiHtml()}`;
        },
        acildi() { K.kaydet(); },
        kapandi() { D.yeni = new Set(); },
    });
    K.eylem('ai-bd-sekme', x => { D.bd = x; K.ciz(); });
    K.eylem('ai-bd-ac', id => {
        const b = K.s.bildirimler.find(x => x.id === id); if (!b) return;
        const ilac = K.s.ilaclar.find(x => b.baslik.startsWith(x.ad));
        if (b.tur === 'stok' && ilac) K.git('ilac', { id: ilac.id });
        else if (b.tur === 'bakici' || b.tur === 'sos') K.git('bakici', { sekme: 'izleyen' });
        else if (['alindi', 'atlandi', 'ertelendi', 'kacti'].includes(b.tur) && K.eylemler['takvim-ac']) K.eylemler['takvim-ac']('hafta');
        else K.snack('Bu bildirimin açılacak bir sayfası yok.');
    });
    K.eylem('ai-temizle', async () => {
        const yedek = K.s.bildirimler.slice(); if (!yedek.length) return;
        const ok = await K.onay({ baslik: 'Geçmiş temizlensin mi?', metin: `${yedek.length} bildirim silinir. Doz kayıtlarınız ve takviminiz etkilenmez.`, evet: 'Evet, temizle', hayir: 'Vazgeç', yikici: true });
        if (!ok) return;
        K.s.bildirimler = []; D.yeni = new Set(); K.yenile();
        K.snack('Geçmiş temizlendi', { eylem: 'Geri al', sure: 10, fn: () => { K.s.bildirimler = yedek.concat(K.s.bildirimler); K.yenile(); K.snack('Bildirimler geri getirildi'); } });
    });

    /* ====================================================================
       6. ACİL DURUM (sos): tam ekran, internetsiz ve misafirken de çalışır
       ==================================================================== */
    const S = { ac: false, acan: null, haber: null, hSaat: '', kisiAcik: false, kimTum: false, siren: false, ara: null, sonSessiz: false };
    document.getElementById('ai-sos') || telefon.insertAdjacentHTML('beforeend', '<div id="ai-sos"></div><div id="ai-ara"></div>');
    const sosKap = () => document.getElementById('ai-sos'), araKap = () => document.getElementById('ai-ara');

    /* Siren: WebAudio ile yükselip alçalan ses. K.sessiz iken susar ama görünür kalır. */
    function sirenBasla() {
        if (S.siren) return;
        S.siren = true; S.sonSessiz = !!K.sessiz;
        const c = K.sesAc();
        if (c) {
            try {
                const o = c.createOscillator(), g = c.createGain();
                o.type = 'sawtooth'; o.frequency.value = 700; g.gain.value = K.sessiz ? 0 : 0.12;
                o.connect(g).connect(c.destination); o.start();
                S.o = o; S.g = g; S.yon = 0;
                const tara = () => { if (!S.o) return; const t = c.currentTime; o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.linearRampToValueAtTime(S.yon ? 700 : 1250, t + 0.9); S.yon = 1 - S.yon; };
                tara(); S.sz = setInterval(tara, 900);
            } catch (e) { S.o = null; }
        }
        S.tz = setInterval(() => { if (S.g) S.g.gain.value = K.sessiz ? 0 : 0.12; if (S.sonSessiz !== !!K.sessiz) { S.sonSessiz = !!K.sessiz; sosCiz(); } }, 250);
        K.titret([300, 150, 300, 150, 300]);
    }
    function sirenDur() {
        if (!S.siren) return;
        S.siren = false; clearInterval(S.sz); clearInterval(S.tz);
        try { if (S.o) { S.o.stop(); S.o.disconnect(); } } catch (e) { /* zaten durmuş */ }
        S.o = null; S.g = null;
    }

    function sosCiz() {
        const kap = sosKap();
        if (!S.ac) { kap.innerHTML = ''; K.perdele(); return; }
        const eski = kap.querySelector('.ai-sos'), kay = eski ? eski.scrollTop : 0;
        const a = document.activeElement;
        const odak = a && kap.contains(a) && a.dataset && a.dataset.e ? `[data-e="${a.dataset.e}"]${a.dataset.x != null ? `[data-x="${CSS.escape(a.dataset.x)}"]` : ''}` : null;
        const kim = K.s.kimlik || {}, kisiler = kim.kisiler || [], n = K.s.bakicilar.length;
        const gez = !K.kilitli, tum = S.kimTum && gez; /* uygulama kilitliyken kimlik ayrıntısı ve başka ekrana geçiş yok */
        const aktif = K.s.ilaclar.filter(i => i.aktif);
        const kimSatir = (et, dg, buyuk) => `<div class="satir-ek ai-kim"><span class="ai-et">${kac(et)}</span><span class="ai-dg ${buyuk ? 'b' : ''}">${dg ? kac(dg) : '<span class="ai-bos">Girilmemiş</span>'}</span></div>`;
        const haberAlt = S.haber === 'gidiyor' ? 'Gönderiliyor, lütfen bekleyin' : K.s.kullanici.misafir ? 'Giriş yapmadığınız için gönderilemez' : n ? `${n} yakınınızın telefonuna sesli acil uyarı gider` : 'Sizi izleyen bir yakınınız yok';
        const sonuc = {
            iletildi: P.serit('tik', `Yakınlarınıza iletildi: ${K.s.bakicilar.map(b => ilkAd(b.ad)).join(', ')}. Saat ${S.hSaat}.`, { tur: 'basari' }),
            ulasmadi: P.serit('bulutkapali', 'Uyarı yakınlarınıza ulaşmamış olabilir: internet yok. Beklemeyin, 112’yi ya da bir yakınınızı arayın.', { tur: 'tehlike', e: 'ai-sos-haber', dugme: 'Yeniden dene' }),
            giris: P.serit('uyari', 'Giriş yapmadığınız için uygulama yakınlarınıza haber veremez. 112’yi ya da yakınınızı telefonla arayın.', { e: gez ? 'ai-sos-giris' : undefined, dugme: gez ? 'Giriş yap' : undefined }),
            yok: P.serit('bilgi', 'Sizi izleyen bir yakınınız yok. 112’yi ya da kayıtlı bir yakınınızı arayın.', { tur: 'bilgi', e: gez ? 'ai-sos-davet' : undefined, dugme: gez ? 'Davet et' : undefined }),
        }[S.haber] || '';
        const kisiAlt = !kisiler.length ? 'Kayıtlı yakın yok, tıbbi kimlikten ekleyin' : kisiler.length === 1 ? `${kisiler[0].ad}, ${kisiler[0].yakinlik}` : `${kisiler[0].ad} ve ${kisiler.length - 1} kişi daha`;
        kap.innerHTML = `<section class="ai-sos" role="dialog" aria-modal="true" aria-labelledby="ai-sos-b" tabindex="-1">
            <header class="ust"><div class="orta"><h1 id="ai-sos-b">Acil durum</h1><p class="alt-yazi">Yardım çağırın ya da yakınlarınıza haber verin.</p></div>${P.ikonDugme('kapat', 'Kapat, yanlışlıkla bastım', { e: 'ai-sos-kapat' })}</header>
            <div class="ic" style="padding-top:6px"><button class="ai-112" data-e="ai-sos-112">${P.ikon('telefon', 40)}<span><b>112’yi ara</b><small>Ambulans, itfaiye, polis. Ücretsiz.</small></span></button>
            ${S.siren ? `<div class="ai-siren-bant" role="status">${P.ikon('siren', 30)}<div><b>Siren çalıyor</b><span>${K.sessiz ? 'Telefonun sesi kapalı, siren duyulmaz.' : 'Yakınınızdakiler sizi duyabilir.'}</span></div></div>${P.dugme('Sireni durdur', { tur: 'ikincil', sinif: 'tam buyuk', e: 'ai-sos-siren', ikon: 'sessiz' })}` : ''}</div>
            ${sonuc ? `<div style="padding-top:12px">${sonuc}</div>` : '<div style="height:16px"></div>'}
            ${P.grup([
                P.satir({ ikon: 'kisiler', ad: 'Yakınlarıma haber ver', alt: haberAlt, e: 'ai-sos-haber', ok: false }),
                P.satir({ ikon: 'telefon', ad: 'Yakınımı ara', alt: kisiAlt, e: 'ai-sos-kisi', ok: kisiler.length > 1 ? undefined : false }),
                S.siren ? '' : P.satir({ ikon: 'siren', ad: 'Sesli siren çal', alt: 'Yakındakilerin dikkatini çeker', e: 'ai-sos-siren', ok: false }),
                gez ? P.satir({ ikon: 'eczane', ad: 'Nöbetçi eczane', alt: 'Eczane ekranını açar', e: 'ai-sos-eczane' }) : '',
            ])}
            ${S.kisiAcik && kisiler.length > 1 ? P.grup(kisiler.map((k, i) => P.satir({ on: P.avatar(k.ad, 44), ad: k.ad, alt: `${k.yakinlik}, ${k.tel}`, sag: P.ikon('telefon', 22), e: 'ai-sos-ara', x: i, ok: false }))) : ''}
            ${P.bolum('Tıbbi kimliğim')}
            <div class="grup"><div class="satir-ek ai-kim2">${[['Kan grubu', kim.kan], ['Alerji', kim.alerji]].map(([et, dg]) => `<div class="ai-kim"><span class="ai-et">${et}</span><span class="ai-dg b">${dg ? kac(dg) : '<span class="ai-bos">Girilmemiş</span>'}</span></div>`).join('')}</div></div>
            ${tum ? P.grup([kimSatir('Kronik hastalıklar', kim.hastalik), kimSatir('Kullandığım ilaçlar', aktif.map(i => `${i.ad}${i.guc ? ' ' + i.guc : ''}`).join(', ')), kimSatir('Not', kim.not), kimSatir('Acil kişi', kisiler.map(k => `${k.ad} (${k.yakinlik}) ${k.tel}`).join(', ')), P.satir({ ikon: 'kalem', ad: 'Tıbbi kimliği düzenle', e: 'ai-sos-kimlik' })]) : ''}
            ${gez ? `<div class="ic" style="padding-top:12px">${P.dugme(tum ? 'Ayrıntıları gizle' : 'Tüm kimlik bilgilerimi göster', { tur: 'ikincil', sinif: 'tam', e: 'ai-sos-kim-tum', ikon: 'kalp' })}</div>` : ''}
            <div class="ic" style="padding-top:28px">${P.dugme('Kapat, yanlışlıkla bastım', { tur: 'metin', sinif: 'tam', e: 'ai-sos-kapat' })}</div>
        </section>`;
        const yeni = kap.querySelector('.ai-sos'); yeni.scrollTop = kay;
        if (odak) { const h = kap.querySelector(odak); if (h) h.focus({ preventScroll: true }); }
        K.perdele();
    }
    function sosAc() {
        if (S.ac) return;
        S.ac = true; S.acan = document.activeElement; S.haber = null; S.kisiAcik = false; S.kimTum = false;
        telefon.classList.add('ai-sos-acik');
        sosCiz(); const s = sosKap().querySelector('.ai-sos'); if (s) s.focus({ preventScroll: true });
        K.titret(60);
    }
    function sosKapat() {
        if (S.ara) araKapat(true);
        sirenDur(); S.ac = false; clearTimeout(S.hz);
        telefon.classList.remove('ai-sos-acik'); sosKap().innerHTML = ''; K.perdele();
        if (S.acan && S.acan.isConnected) S.acan.focus({ preventScroll: true });
        S.acan = null;
    }

    /* --- Arama taklidi: 112 için 5 saniyelik geri sayım, sonra "aranıyor" --- */
    const mmss = ms => { const s = Math.floor(ms / 1000); return `${K.iki(Math.floor(s / 60))}:${K.iki(s % 60)}`; };
    function araCiz() {
        const a = S.ara, kap = araKap();
        if (!a) { kap.innerHTML = ''; return; }
        const yuz = a.tur === '112';
        kap.innerHTML = `<section class="ai-ara kutu-zemin" role="alertdialog" aria-label="${yuz ? '112 araması' : kac(a.ad) + ' araması'}" tabindex="-1">
            ${a.durum === 'sayim' ? `<p style="font-size:var(--y19)">112 Acil Çağrı Merkezi</p><div class="ai-sayac" id="ai-sayac" role="timer" aria-live="polite">${a.sn}</div><p>saniye sonra aranacak</p><div class="esnek"></div><button class="ai-ara-dugme kirmizi" data-e="ai-ara-hemen">${P.ikon('telefon', 30)}Hemen ara</button><button class="ai-ara-dugme cerceve" data-e="ai-ara-vazgec">Vazgeç</button>`
            : `<div class="ai-halka">${P.ikon('telefon', 44)}</div><h2>${yuz ? '112 aranıyor' : kac(a.ad) + ' aranıyor'}</h2><p style="margin-top:8px">${yuz ? 'Konuşabiliyorsanız adresinizi ve ne olduğunu söyleyin.' : `${kac(a.yakinlik || '')}${a.tel ? ', ' + kac(a.tel) : ''}`}</p><p class="sayi" id="ai-sure" style="margin-top:18px;font-size:var(--y22)">${mmss(Date.now() - a.bas)}</p><div class="esnek"></div><button class="ai-ara-dugme kirmizi" data-e="ai-ara-bitir">${P.ikon('telefon', 30)}Aramayı bitir</button>`}
            <p class="kucuk">Gerçek bir arama yapılmaz.</p></section>`;
        const b = kap.querySelector('[data-e="ai-ara-vazgec"]') || kap.querySelector('button'); if (b) b.focus({ preventScroll: true }); /* yanlışlıkla Enter ile hemen aranmasın: odak Vazgeç'te */
    }
    function araAc(o) {
        if (S.ara) return;
        sirenDur(); S.ara = { ...o, durum: o.tur === '112' ? 'sayim' : 'araniyor', sn: 5, bas: Date.now() };
        telefon.classList.add('ai-ara-acik'); sosCiz(); sosKap().inert = true; araCiz();
        clearInterval(S.az); S.az = setInterval(araTik, 1000); K.titret(40);
    }
    function aramayaGec() { const a = S.ara; if (!a || a.durum !== 'sayim') return; a.durum = 'araniyor'; a.bas = Date.now(); K.titret([200, 100, 200]); araCiz(); }
    function araTik() {
        const a = S.ara; if (!a) return;
        if (a.durum === 'sayim') {
            a.sn--;
            if (a.sn <= 0) aramayaGec(); else { const e = document.getElementById('ai-sayac'); if (e) e.textContent = a.sn; K.titret(25); }
        } else { const e = document.getElementById('ai-sure'); if (e) e.textContent = mmss(Date.now() - a.bas); }
    }
    function araKapat(sessiz) {
        clearInterval(S.az); S.ara = null; telefon.classList.remove('ai-ara-acik'); araKap().innerHTML = ''; sosKap().inert = !!(K._sheet || K.alarmDurum);
        if (!sessiz && S.ac) { const b = sosKap().querySelector('[data-e="ai-sos-112"]') || sosKap().querySelector('.ai-sos'); if (b) b.focus({ preventScroll: true }); }
    }

    /* Geri tuşu, Esc ve alt çubuk önce açık acil durum penceresini kapatır */
    const geriEski = K.geri;
    K.geri = () => { if (K._sheet || K.alarmDurum) return geriEski(); /* üstteki pencere ve alarm önce */
        if (S.ara) return araKapat();
        if (S.ac) return sosKapat();
        return geriEski();
    };
    /* Demo kumandasından başka ekrana ya da yeni veriye geçilince pencere açık kalmasın */
    document.addEventListener('click', ev => { if ((S.ac || S.ara) && ev.target.closest && ev.target.closest('[data-e="atlas"], [data-x="dolu"], [data-x="ilk"], [data-x="yarin"]')) sosKapat(); }, true);
    /* Sekme tuşu açık acil durum penceresinin içinde kalsın */
    document.addEventListener('keydown', ev => {
        if (ev.key !== 'Tab' || (!S.ac && !S.ara)) return;
        const kap = S.ara ? araKap() : sosKap();
        const o = [...kap.querySelectorAll('button:not(:disabled),input,[tabindex="0"]')]; if (!o.length) return;
        const i = o.indexOf(document.activeElement);
        if (ev.shiftKey && i <= 0) { ev.preventDefault(); o[o.length - 1].focus(); } else if (!ev.shiftKey && i === o.length - 1) { ev.preventDefault(); o[0].focus(); } else if (i === -1) { ev.preventDefault(); o[0].focus(); }
    });

    /* Uygulama kilitlenince kimlik ayrıntısı kapanır; demo sıfırlanınca modül durumu temizlenir */
    K.kilitlenince = (K.kilitlenince || []).concat(() => { S.kimTum = false; if (S.ac) sosCiz(); });
    K.sifirlaninca = (K.sifirlaninca || []).concat(() => {
        sosKapat(); clearTimeout(D.qrZ); if (D.dv) clearTimeout(D.dv.z);
        Object.assign(S, { haber: null, hSaat: '', kisiAcik: false, kimTum: false });
        Object.assign(D, { sekme: null, dv: null, kod: '', kodTohum: null, kodHata: '', onizleme: null, kodYuk: false, ez: 'eczane', il: '', ilce: '', yeni: new Set(), bd: 'gecmis', goz: null, gozHasta: null, hm: null, hmB: null, rc: null });
    });

    K.eylem({
        sos: sosAc,
        'ai-sos-kapat': sosKapat,
        'ai-sos-112': () => araAc({ tur: '112' }),
        'ai-ara-vazgec': () => araKapat(),
        'ai-ara-hemen': aramayaGec,
        'ai-ara-bitir': () => araKapat(),
        'ai-sos-siren': () => { if (S.siren) sirenDur(); else sirenBasla(); sosCiz(); },
        'ai-sos-kim-tum': () => { S.kimTum = !S.kimTum; sosCiz(); },
        'ai-sos-kisi': () => {
            const k = (K.s.kimlik.kisiler || []);
            if (!k.length) { if (!K.kilitli) { sosKapat(); K.git('kimlik'); } return; }
            if (k.length === 1) return araAc({ tur: 'kisi', ad: k[0].ad, yakinlik: k[0].yakinlik, tel: k[0].tel });
            S.kisiAcik = !S.kisiAcik; sosCiz();
        },
        'ai-sos-ara': x => { const k = K.s.kimlik.kisiler[+x]; if (k) araAc({ tur: 'kisi', ad: k.ad, yakinlik: k.yakinlik, tel: k.tel }); },
        'ai-sos-eczane': () => { if (K.kilitli) return; sosKapat(); D.ez = 'eczane'; K.git('eczane'); },
        'ai-sos-kimlik': () => { if (K.kilitli) return; sosKapat(); K.git('kimlik'); },
        'ai-sos-giris': () => { if (K.kilitli) return; sosKapat(); K.git('giris'); },
        'ai-sos-davet': () => { if (K.kilitli) return; sosKapat(); K.git('bakici', { sekme: 'izleyen' }); },
        'ai-sos-haber': () => {
            if (S.haber === 'gidiyor') return;
            if (K.s.kullanici.misafir) { S.haber = 'giris'; sosCiz(); return; }
            const n = K.s.bakicilar.length;
            if (!n) { S.haber = 'yok'; sosCiz(); return; }
            S.haber = 'gidiyor'; sosCiz(); K.titret(40);
            clearTimeout(S.hz);
            S.hz = setTimeout(() => {
                if (K.s.cevrimdisi) S.haber = 'ulasmadi';
                else { S.haber = 'iletildi'; S.hSaat = K.saatYaz(K.simdi()); K.olay('sos', 'Acil uyarı gönderildi', `${n} yakınınıza iletildi`); K.kaydet(); }
                if (S.ac) sosCiz();
            }, 1500);
        },
    });
})();
