/* Karşılama (ilk kurulum), giriş, kayıt, premium. Eylem öneki: gr- */
(function () {
    const K = window.K, P = window.P, kac = K.kac;

    document.head.insertAdjacentHTML('beforeend', `<style>
/* ---- ortak üst bant: kutu rengi ---- */
.gr-bant { padding: 48px 16px 24px; }
.gr-bant h1:focus-visible { outline: 0; }
.gr-sira { display: flex; align-items: center; gap: 12px; min-height: 48px; }
.gr-bant h1 { font-size: var(--y30); line-height: 1.15; font-weight: 700; letter-spacing: -0.012em; text-wrap: balance; margin: 18px 0 0; padding: 0 4px; outline: 0; }
.gr-bant > p { color: var(--kutu-yazi2); font-size: var(--y17); margin: 8px 0 0; padding: 0 4px; }
.gr-ilerleme { flex: 1; display: flex; gap: 6px; }
.gr-ilerleme i { flex: 1; height: 22px; border-radius: 8px; background: var(--kutu-goz); display: grid; place-items: center; color: var(--kutu); }
.gr-ilerleme i.k { background: var(--kutu-kapak2); }
.gr-ilerleme i.su { outline: 2px solid #fff; outline-offset: 2px; }
.gr-sayac { flex: none; font-size: var(--y14); color: var(--kutu-yazi2); font-variant-numeric: tabular-nums; }
.gr-hero { margin-top: 24px; }
.gr-hero .kg.yok .yuva { opacity: 1; height: 104px; }
.gr-hero .kg.yok .kalt { opacity: 0.9; }
.gr-saatkutu { margin-top: 22px; }
.gr-saatkutu .yuva { height: 84px; }
.gr-saat { position: absolute; inset: 0; display: grid; place-items: center; font-size: var(--y15); font-weight: 700; font-variant-numeric: tabular-nums; color: #fff; }
.gr-govde { padding: 20px 16px 0; }
.gr-govde > p { padding: 0 4px; }
.gr-sonbosluk { height: 48px; }
@keyframes grAc { from { transform: none; } to { transform: rotateX(-96deg); } }
.gr-oyna .kapak { animation: grAc 0.6s cubic-bezier(0.3, 0.9, 0.3, 1) both; }
.gr-oyna .kg:nth-child(1) .kapak { animation-delay: 0.35s; }
.gr-oyna .kg:nth-child(2) .kapak { animation-delay: 0.55s; }
.gr-oyna .kg:nth-child(3) .kapak { animation-delay: 0.75s; }
.gr-oyna .kg:nth-child(4) .kapak { animation-delay: 0.95s; }
@media (prefers-reduced-motion: reduce) { .gr-oyna .kapak { animation: none; } }
/* ---- form ---- */
.gr-sifre { position: relative; }
.gr-sifre .girdi { padding-right: 60px; }
.gr-goz { position: absolute; right: 4px; top: 4px; width: 48px; height: 48px; border-radius: 12px; display: grid; place-items: center; color: var(--murekkep2); }
.gr-goz[aria-pressed='true'] { color: var(--vurgu-yazi); }
.gr-unuttum { display: flex; justify-content: flex-end; margin: -8px 0 8px; }
.gr-veya { display: flex; align-items: center; gap: 12px; margin: 16px 0; color: var(--murekkep2); font-size: var(--y15); }
.gr-veya::before, .gr-veya::after { content: ''; flex: 1; height: 1px; background: var(--cizgi); }
.gr-not { text-align: center; color: var(--murekkep2); font-size: var(--y15); margin: 2px 8px 0; }
.gr-alt-satir { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px 4px; margin-top: 14px; color: var(--murekkep2); font-size: var(--y15); text-align: center; }
.gr-donus { width: 20px; height: 20px; border-radius: 50%; border: 3px solid currentColor; border-right-color: transparent; animation: grDon 0.8s linear infinite; flex: none; }
@keyframes grDon { to { transform: rotate(1turn); } }
@media (prefers-reduced-motion: reduce) { .gr-donus { animation-duration: 2.4s; } }
.gr-guc { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 10px; }
.gr-guc i { height: 8px; border-radius: 99px; background: var(--yuzey2); box-shadow: inset 0 0 0 1px var(--cizgi); }
.gr-guc i.d { background: var(--vurgu); box-shadow: none; }
.gr-guc-yazi { margin-top: 8px; font-size: var(--y15); color: var(--murekkep2); }
.gr-guc-yazi b { color: var(--murekkep); }
/* ---- rıza satırları ---- */
.gr-riza { position: relative; }
.gr-riza + .gr-riza { border-top: 1px solid var(--cizgi); }
.gr-riza.hatali { border-left: 4px solid var(--tehlike); }
.gr-riza-ana { width: 100%; min-height: 66px; padding: 14px 16px; display: flex; gap: 14px; align-items: flex-start; text-align: left; }
.gr-riza-ana .goz-isaret { margin-top: 2px; }
.gr-riza-ana .ad { display: block; font-size: var(--y17); font-weight: 600; line-height: 1.3; }
.gr-riza-ana .alt-yazi { display: block; margin-top: 2px; font-size: var(--y15); color: var(--murekkep2); line-height: 1.35; }
.gr-riza-ana .etiket { margin-bottom: 6px; }
.gr-riza-oku { padding: 0 16px 6px 54px; }
.gr-riza .hata { margin: 0 16px 12px 54px; color: var(--tehlike); font-size: var(--y15); font-weight: 600; }
/* ---- izin penceresi taklidi ---- */
.gr-izin-ic { display: grid; justify-items: center; gap: 14px; text-align: center; padding: 6px 22px 8px; }
.gr-izin-ic .simge { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: var(--vurgu-zemin); color: var(--vurgu-yazi); }
.gr-izin-soru { font-size: var(--y19); font-weight: 600; line-height: 1.35; }
.gr-izin-alt { color: var(--murekkep2); font-size: var(--y15); }
/* ---- premium ---- */
.gr-fiyat { flex: none; margin-left: 8px; font-weight: 700; font-size: var(--y17); font-variant-numeric: tabular-nums; white-space: nowrap; }
.gr-alt { flex: 1; display: grid; gap: 8px; }
.gr-alt-not { text-align: center; font-size: var(--y15); color: var(--murekkep2); }
.gr-dipnot { margin: 12px 20px 0; color: var(--murekkep2); font-size: var(--y15); }
</style>`);

    /* ---------- Ortak ---------- */
    const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const BAGLANTI = 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.';
    const hash = s => { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return String(h); };
    const hesaplar = () => (K.s.hesaplar = K.s.hesaplar || [{ eposta: 'ayse@ornek.com', ad: 'Ayşe Yılmaz', h: hash('ilac1234') }]);
    const odakla = () => setTimeout(() => { const h = document.querySelector('.ekran .girdi.hatali, .ekran .gr-riza.hatali .gr-riza-ana'); if (h) h.focus(); }, 0);

    const bosKutu = () => P.kutu(K.DILIMLER.map(d => ({ id: d.id, ad: d.ad, durum: 'yok', dozlar: [], alinan: 0, toplam: 0 })), { e: 'gr-goz' });
    const saatKutu = v => `<div class="kutu gr-saatkutu" role="group" aria-label="Önerilen vakitler">${K.DILIMLER.map(d => `<div class="kg"><span class="yuva"><span class="gr-saat">${v[d.id]}</span><span class="kapak"><span class="m"></span></span></span><span class="kad">${d.ad}</span></div>`).join('')}</div>`;
    K.eylem('gr-goz', x => { const d = K.DILIMLER.find(g => g.id === x); K.snack(`${d.ad} gözü boş. İlaç eklediğinizde burada görünür.`); });

    const bant = ({ adim, geri, baslik, alt, ek = '' }) => `<section class="bugun-kutu kutu-zemin gr-bant"><div class="gr-sira">${geri ? P.ikonDugme('geri', 'Geri', { e: 'geri' }) : ''}${adim ? `<div class="gr-ilerleme" role="img" aria-label="Adım ${adim} / ${TOPLAM}">${Array.from({ length: TOPLAM }, (_, i) => `<i class="${i < adim - 1 ? 'k' : ''} ${i === adim - 1 ? 'su' : ''}">${i < adim - 1 ? P.ikon('tik', 14) : ''}</i>`).join('')}</div><span class="gr-sayac" aria-hidden="true">${adim} / ${TOPLAM}</span>` : ''}</div><h1 id="gr-baslik" tabindex="-1">${kac(baslik)}</h1>${alt ? `<p>${kac(alt)}</p>` : ''}${ek}</section>`;

    const yukDugme = (yazi, yuk, e) => `<button class="dugme ana tam buyuk" data-e="${e}" aria-busy="${yuk}">${yuk ? '<i class="gr-donus" aria-hidden="true"></i>' : ''}<span>${kac(yazi)}</span></button>`;
    const sifreAlani = ({ id, etiket, deger, goster, hata, g, enter, alt = '' }) => `<div class="alan"><span id="${id}-et">${kac(etiket)}</span><div class="gr-sifre"><input id="${id}" class="girdi ${hata ? 'hatali' : ''}" type="${goster ? 'text' : 'password'}" value="${kac(deger)}" autocomplete="off" data-g="${g}" ${enter ? `data-enter="${enter}"` : ''} aria-labelledby="${id}-et" ${hata ? `aria-invalid="true" aria-describedby="${id}-h"` : ''}><button type="button" class="gr-goz" data-e="gr-goster" aria-pressed="${!!goster}" aria-label="${goster ? 'Şifreyi gizle' : 'Şifreyi göster'}">${P.ikon(goster ? 'gozkapali' : 'goz')}</button></div>${hata ? `<div class="hata" id="${id}-h" role="alert">${kac(hata)}</div>` : ''}${alt}</div>`;

    /* Giriş ya da kayıt bitince: kurulum sürüyorsa karşılamaya, uygulama içinden gelindiyse geldiği yere */
    const girisBitti = metin => {
        const onceki = K.yigin[K.yigin.length - 2];
        if (!K.s.kurulum) { const d = D(); d.adim = Math.max(d.adim, 2); K.sekme('karsilama'); }
        else if (onceki && !['karsilama', 'giris', 'kayit'].includes(onceki.ad)) K.geri();
        else K.sekme('bugun');
        K.kaydet();
        K.snack(metin);
    };
    const adBas = ad => (ad || '').trim().split(' ')[0];

    /* =====================================================================
       KARŞILAMA
       ===================================================================== */
    const TOPLAM = 6;
    const D = () => (K.s.karsilama = K.s.karsilama || { adim: 1, kim: 'ben' });
    let acilis = false;      // açılış hareketi bir kez oynar
    let gosterilen = null;   // gösterilen adım: kaydırma ve odak yalnız adım değişince sıfırlanır
    let deneme = { durum: 'yok', kalan: 0, zaman: null, tam: false };

    const KIMLER = [
        ['ben', 'Kendim için', 'Alarmlar bu telefonda çalar.'],
        ['yakin', 'Yakınım için', 'Annem, babam ya da baktığım biri. Takibi Aile ekranında kurarsınız.'],
        ['ikisi', 'Hem kendim hem yakınım için', 'Kendi kutunuzu kurar, yakınınızı da Aile ekranında eklersiniz.'],
    ];
    const kimAd = k => ({ ben: 'Yalnız kendim', yakin: 'Yakınım', ikisi: 'Kendim ve yakınım' })[k];
    const ORNEK_HAP = { form: 'tablet', renk: '#f7a8b8', renk2: '#d9738a' };

    const gunSorunu = () => K.gunDuzeniSorunu(K.s.ayar.uyanma || '08:00', K.s.ayar.uyku || '23:00');
    const aralikTamam = () => !gunSorunu();
    const vakitler = () => K.vakitHesapla(K.s.ayar.uyanma || '08:00', K.s.ayar.uyku || '23:00');
    const izinTamam = () => K.s.izin.bildirim && K.s.izin.alarm;

    const denemeDurdur = () => { clearInterval(deneme.zaman); deneme = { durum: 'yok', kalan: 0, zaman: null, tam: false }; };
    /* Çift dokunuş ikinci adımı atlatmasın: adım değişince kısa süre ileri dokunuşlar yok sayılır */
    let sonAdimMs = 0;
    const adimaGit = (n, yon) => { denemeDurdur(); D().adim = n; sonAdimMs = Date.now(); K.kaydet(); K.ciz(yon); };
    const yeniAdim = () => Date.now() - sonAdimMs < 600;

    function adim1() {
        const girisli = !K.s.kullanici.misafir && K.s.kullanici.eposta;
        return bant({ adim: 1, baslik: 'Boş kutunuz hazır', alt: 'İlaçlarınızı ekleyin; saati gelince telefonunuz çalar, aldığınızda gözün kapağı kapanır.', ek: `<div class="gr-hero ${acilis ? '' : 'gr-oyna'}">${bosKutu()}</div>` })
            + `<div class="gr-govde"><p class="ikincil-yazi">Kurulum ${TOPLAM} kısa adım sürer. İstediğiniz adımı atlayabilirsiniz.</p>${girisli ? '' : P.dugme('Hesabım var, giriş yap', { tur: 'ikincil', e: 'gr-hesap', sinif: 'tam', stil: 'margin-top:18px' })}</div>`
            + (girisli ? `<div style="margin-top:18px">${P.serit('tik', `${K.s.kullanici.eposta} hesabıyla giriş yaptınız.`, { tur: 'basari' })}</div>` : '');
    }
    function adim2(d) {
        return bant({ adim: 2, geri: true, baslik: 'İlaçlar kimin için?', alt: 'Kutuyu buna göre kuracağız.' })
            + '<div class="bosluk"></div>' + P.secenekler(KIMLER, d.kim, 'gr-kim')
            + (d.kim === 'ben' ? '' : `<div style="height:12px"></div>${P.serit('kisiler', d.kim === 'yakin' ? 'Kurulumun sonunda sizi Aile ekranına götüreceğiz. Yakınınızın size vereceği kodu orada girersiniz.' : 'Kendi kutunuzu kurduktan sonra yakınınızı da Aile ekranında ekleyebilirsiniz. Yakınınızın vereceği kodu orada girersiniz.', { tur: 'bilgi' })}`);
    }
    function adim3() {
        const a = K.s.ayar;
        return bant({ adim: 3, geri: true, baslik: 'Gününüz ne zaman başlar?', alt: 'Kutunun dört gözü bu saatlere göre önerilir.', ek: saatKutu(vakitler()) })
            + '<div class="bosluk"></div>'
            + (aralikTamam() ? '' : P.serit('uyari', gunSorunu()))
            + P.grup([
                P.satir({ ikon: 'gunes', ad: 'Uyanma saati', sag: `<b class="sayi">${a.uyanma}</b>`, e: 'gr-saat-sec', x: 'uyanma' }),
                P.satir({ ikon: 'ay', ad: 'Uyku saati', sag: `<b class="sayi">${a.uyku}</b>`, e: 'gr-saat-sec', x: 'uyku' }),
            ])
            + '<p class="aciklama" style="margin-top:12px">Doz saatlerini ilaç eklerken siz seçersiniz; bunlar yalnız öneridir.</p>';
    }
    function adim4() {
        return bant({ adim: 4, geri: true, baslik: 'Bu yazıyı rahat okuyor musunuz?', alt: 'Seçtiğiniz boyut hemen uygulanır. Ayarlar’dan değiştirebilirsiniz.' })
            + P.bolum('Örnek satır')
            + P.grup([P.satir({ on: P.hap(ORNEK_HAP, 48), ad: 'Örnek ilaç 50 mg', alt: '08:00, yemekten sonra', sag: P.durumEtiketi('bekliyor'), ok: false })])
            + P.bolum('Yazı boyutu')
            + P.secenekler([['standart', 'Evet, böyle iyi', 'Standart yazı ve düğmeler'], ['buyuk', 'Hayır, daha büyük olsun', 'Kolay Mod: büyük yazı ve büyük düğmeler']], K.s.ayar.kolay ? 'buyuk' : 'standart', 'gr-yazi');
    }
    function adim5() {
        const i = K.s.izin;
        if (deneme.durum === 'calindi' && deneme.tam && !K.alarmDurum) deneme.durum = 'evet';
        let deneBlok = '';
        if (!i.bildirim) deneBlok = P.serit('bilgi', 'Test alarmı için önce bildirim izni gerekir.', { tur: 'bilgi' });
        else {
            const dd = deneme.durum;
            const bt = (m, o) => `<div class="ic">${P.dugme(m, o)}</div>`;
            deneBlok = P.bolum('Test alarmı', '', 'Sesi açın. Alarmın gerçekten çaldığını şimdi görün.') + `<div aria-live="polite">${
                dd === 'bekle' ? bt(`Alarm ${deneme.kalan} saniye sonra çalacak`, { tur: 'ikincil', kapali: true, sinif: 'tam' })
                : dd === 'calindi' ? `<div class="ic"><p style="font-weight:600;font-size:var(--y19);margin:0 0 10px">Alarm çaldı mı?</p><div class="dugmeler">${P.dugme('Evet, çaldı', { tur: 'ikincil', e: 'gr-cevap', x: 'evet' })}${P.dugme('Duymadım', { tur: 'ikincil', e: 'gr-cevap', x: 'hayir' })}</div></div>`
                : dd === 'evet' ? P.serit('tik', 'Alarmınız çalışıyor.', { tur: 'basari' }) + bt('Yeniden dene', { tur: 'metin', e: 'gr-deneme', sinif: 'tam' })
                : dd === 'hayir' ? P.serit('uyari', 'Alarm duyulmadı. Telefonun sesini ve Rahatsız Etme modunu kontrol edin. Sürerse Ayarlar > İzinler ekranındaki adımlara bakın.') + bt('Yeniden dene', { tur: 'ikincil', e: 'gr-deneme', sinif: 'tam' })
                : bt('5 saniye sonra test alarmını çal', { tur: 'ikincil', e: 'gr-deneme', sinif: 'tam', ikon: 'zil' })}</div>`;
        }
        return bant({ adim: 5, geri: true, baslik: 'Alarm için iki izin gerekir', alt: 'İlaç saatinde telefonunuzu çaldırabilmemiz için gerekli. İzinler yalnız hatırlatma içindir.' })
            + '<div class="bosluk"></div>'
            + P.grup([
                P.satir({ on: P.goz(i.bildirim ? 'alindi' : 'bos', 28), ad: 'Bildirim izni', alt: i.bildirim ? 'Hatırlatmalar bildirim olarak görünür.' : 'Kapalı. Bildirim gelmez, alarm çalmaz.', sag: P.durumEtiketi(i.bildirim ? 'alindi' : 'atlandi', i.bildirim ? 'Açık' : 'Kapalı'), ok: false }),
                P.satir({ on: P.goz(i.alarm ? 'alindi' : 'bos', 28), ad: 'Tam zamanında alarm', alt: i.alarm ? 'Alarm saatinde çalar.' : 'Kapalı. Alarm birkaç dakika geç çalabilir.', sag: P.durumEtiketi(i.alarm ? 'alindi' : 'atlandi', i.alarm ? 'Açık' : 'Kapalı'), ok: false }),
            ])
            + `<div style="height:12px"></div>` + deneBlok
            + (izinTamam() ? `<div style="height:16px"></div>${P.serit('pil', 'Pil ayarı ve kilit ekranında tam ekran alarm için kurulumdan sonra Ayarlar > İzinler ekranına bakın.', { tur: 'bilgi' })}` : '')
            + '<div class="gr-sonbosluk"></div>';
    }
    function adim6(d) {
        const a = K.s.ayar, i = K.s.izin, eksik = [!i.bildirim && 'bildirim', !i.alarm && 'alarm'].filter(Boolean);
        const alt = { ben: 'Adını ve saatini girmeniz yeterli. Alarm saati gelince çalar.', yakin: 'Yakınınızın ilaçları kendi telefonunda çalar. Aile ekranında yakınınızın size vereceği kodu girin; ilaç aldığında ya da dozunu işaretlemediğinde haberiniz olur.', ikisi: 'Adını ve saatini girmeniz yeterli. Yakınınızı da Aile ekranında ekleyebilirsiniz.' }[d.kim];
        return bant({ adim: 6, geri: true, baslik: d.kim === 'yakin' ? 'Şimdi yakınınızı takip edelim' : 'İlk ilacınızı ekleyelim', alt, ek: `<div class="gr-hero">${bosKutu()}</div>` })
            + P.bolum('Kurulum özeti', '', 'Değiştirmek için satıra dokunun.')
            + P.grup([
                P.satir({ ikon: 'kisiler', ad: 'Kimin için', alt: kimAd(d.kim), e: 'gr-adim', x: 2 }),
                P.satir({ ikon: 'saat', ad: 'Uyanma ve uyku', alt: `${a.uyanma} ve ${a.uyku}`, e: 'gr-adim', x: 3 }),
                P.satir({ ikon: 'gozluk', ad: 'Yazı boyutu', alt: a.kolay ? 'Büyük, Kolay Mod' : 'Standart', e: 'gr-adim', x: 4 }),
                P.satir({ ikon: 'zil', ad: 'Alarm izni', alt: eksik.length ? `Eksik: ${eksik.join(' ve ')}. Ayarlar > İzinler ekranından açabilirsiniz.` : 'Bildirim ve alarm açık', e: 'gr-adim', x: 5 }),
            ])
            + (d.kim === 'ben' ? '' : `<div style="height:12px"></div>${P.grup([d.kim === 'yakin' ? P.satir({ ikon: 'hap', ad: 'Kendi ilacımı ekle', alt: 'Kutunuza kendi ilacınızı da kurun', e: 'gr-bitir', x: 'ekle' }) : P.satir({ ikon: 'kisiler', ad: 'Yakınımı takip et', alt: 'Aile ekranında yakınınızın kodunu girin', e: 'gr-bitir', x: 'aile' })])}`)
            + '<div class="gr-sonbosluk"></div>';
    }

    K.ekran('karsilama', {
        altli: true,
        ciz() {
            const d = D(); if (d.adim > TOPLAM) d.adim = TOPLAM;
            return [null, adim1, adim2, adim3, adim4, adim5, adim6][d.adim](d);
        },
        alt() {
            const d = D(), atla = P.dugme('Atla', { tur: 'metin', e: 'gr-atla', sinif: 'dar' });
            if (d.adim === 1) return P.dugme('Başla', { e: 'gr-ileri', sinif: 'tam buyuk' });
            if (d.adim === 5) return izinTamam() ? P.dugme('Devam et', { e: 'gr-ileri', sinif: 'buyuk' }) : atla + P.dugme('İzinleri ver', { e: 'gr-izinler', sinif: 'buyuk' });
            if (d.adim === 6) return P.dugme(d.kim === 'yakin' ? 'Sonra kurarım' : 'Sonra eklerim', { tur: 'metin', e: 'gr-bitir', x: '', sinif: 'dar' }) + P.dugme(d.kim === 'yakin' ? 'Yakını takip et' : 'İlaç ekle', { e: 'gr-bitir', x: d.kim === 'yakin' ? 'aile' : 'ekle', sinif: 'buyuk' });
            return atla + P.dugme('Devam et', { e: 'gr-ileri', sinif: 'buyuk' });
        },
        acildi(el, p, ilk) {
            const d = D();
            if (gosterilen !== d.adim) {
                gosterilen = d.adim; el.scrollTop = 0;
                const h = el.querySelector('#gr-baslik'); if (h && !ilk) h.focus({ preventScroll: true });
            }
            if (d.adim === 1 && !acilis) acilis = true;
        },
        kapandi() { denemeDurdur(); gosterilen = null; },
        geri() { const d = D(); if (d.adim > 1) { adimaGit(d.adim - 1, 'sol'); return false; } },
    });

    K.eylem({
        'gr-ileri': () => {
            const d = D();
            if (yeniAdim()) return;
            if (d.adim === 3 && !aralikTamam()) { K.snack(gunSorunu()); return; }
            if (d.adim < TOPLAM) adimaGit(d.adim + 1, 'sag');
        },
        'gr-adim': x => adimaGit(+x, 'sol'),
        'gr-hesap': () => K.git('giris'),
        'gr-kim': x => { D().kim = x; K.yenile(); },
        'gr-yazi': x => { K.s.ayar.kolay = x === 'buyuk'; K.temaUygula(); K.yenile(); },
        'gr-saat-sec': async x => {
            const a = K.s.ayar, s = await K.saatSor(x === 'uyanma' ? 'Uyanma saati' : 'Uyku saati', a[x] || (x === 'uyanma' ? '08:00' : '23:00'));
            if (!s) return;
            a[x] = s; a.vakitler = vakitler(); K.yenile();
        },
        'gr-atla': async () => {
            const d = D(), i = K.s.izin;
            if (yeniAdim()) return;
            if (d.adim === 3 && K.gunDuzeniSorunu(K.s.ayar.uyanma, K.s.ayar.uyku)) { K.s.ayar.uyanma = '08:00'; K.s.ayar.uyku = '23:00'; K.s.ayar.vakitler = K.vakitHesapla('08:00', '23:00'); }
            if (d.adim === 5 && !izinTamam()) {
                const neden = [!i.bildirim && 'Bildirim izni olmadan ilaç alarmı çalmaz ve hatırlatma görünmez.', !i.alarm && 'Tam zamanında alarm izni olmadan alarm birkaç dakika geç çalabilir.'].filter(Boolean).join(' ');
                const yine = await K.onay({ baslik: 'İzinler eksik kalsın mı?', metin: `${neden} Sonradan Ayarlar > İzinler ekranından açabilirsiniz. Bugün ekranında da bir uyarı görünür.`, evet: 'Yine de atla', hayir: 'İzinleri ver', vurguHayir: true });
                if (!yine) { K.eylemler['gr-izinler'](); return; }
            }
            if (d.adim < TOPLAM) adimaGit(d.adim + 1, 'sag');
        },
        'gr-bitir': x => {
            denemeDurdur();
            const d = D();
            K.s.kurulum = true; K.s.kimIcin = d.kim; K.s.ayar.vakitler = vakitler();
            delete K.s.karsilama; K.sonCalma = K.simdiDk(); K.kaydet();
            K.sekme('bugun');
            if (x === 'ekle') K.git('ekle');
            else if (x === 'aile') { if (K.eylemler['ai-segment']) K.eylemler['ai-segment']('takip'); K.git('bakici', { sekme: 'takip' }); }
        },
        'gr-deneme': () => {
            if (deneme.durum === 'bekle') return;
            if (!K.s.izin.bildirim) { K.snack('Bildirim izni kapalı. Önce izin verin.'); return; }
            clearInterval(deneme.zaman);
            deneme = { durum: 'bekle', kalan: 5, tam: false, zaman: setInterval(() => {
                if (K.tepe().ad !== 'karsilama') { denemeDurdur(); return; }
                if (--deneme.kalan > 0) { K.ciz(); return; }
                clearInterval(deneme.zaman); deneme.zaman = null; deneme.durum = 'calindi';
                K.alarmCal([], { test: true }); deneme.tam = !!K.alarmDurum; K.ciz();
            }, 1000) };
            K.ciz();
        },
        'gr-cevap': x => { deneme.durum = x; K.ciz(); },
    });

    /* Android izin penceresi taklidi */
    const iznSor = (baslik, ikon, soru, alt) => new Promise(coz => {
        let s = null;
        K._grIzin = v => { s = v; K.sheetKapat(); };
        K.sheet({
            baslik, kilitli: true, dikey: true,
            icerik: `<div class="gr-izin-ic"><span class="simge">${P.ikon(ikon, 28)}</span><p class="gr-izin-soru">${kac(soru)}</p>${alt ? `<p class="gr-izin-alt">${kac(alt)}</p>` : ''}</div>`,
            alt: `${P.dugme('İzin ver', { e: 'gr-izin', x: '1', sinif: 'tam' })}${P.dugme('İzin verme', { tur: 'ikincil', e: 'gr-izin', x: '0', sinif: 'tam' })}`,
            kapandi: () => coz(s),
        });
    });
    const alarmAyari = () => new Promise(coz => {
        let acik = false, tamam = false;
        K._grAlarm = { degis: () => { acik = !acik; K.sheetCiz(); }, bitti: () => { tamam = true; K.sheetKapat(); } };
        K.sheet({
            baslik: 'Alarmlar ve hatırlatıcılar', kilitli: true,
            icerik: () => `<p>Telefonun ayarlarındasınız. İlaç Hatırlatıcı’nın saati geldiğinde alarm çaldırabilmesi için izni açın.</p>${P.grup([P.anahtar({ ikon: 'zil', ad: 'Alarm ve hatırlatıcı kurmaya izin ver', acik, e: 'gr-alarm-anahtar' })])}`,
            alt: P.dugme('Uygulamaya dön', { e: 'gr-alarm-bitti', sinif: 'tam' }),
            kapandi: () => coz(tamam ? acik : null),
        });
    });
    K.eylem({
        'gr-izin': x => K._grIzin(x === '1'),
        'gr-alarm-anahtar': () => K._grAlarm.degis(),
        'gr-alarm-bitti': () => K._grAlarm.bitti(),
        'gr-izinler': async () => {
            const i = K.s.izin;
            if (!i.bildirim) {
                const v = await iznSor('Bildirim izni', 'zil', '“İlaç Hatırlatıcı” uygulamasının size bildirim göndermesine izin verilsin mi?');
                if (v === null) return;
                i.bildirim = v; K.yenile();
            }
            if (!i.alarm) {
                const v = await alarmAyari();
                if (v === null) return;
                i.alarm = v; K.yenile();
            }
            if (!izinTamam()) K.snack('Bazı izinler kapalı kaldı. İsterseniz yeniden verebilirsiniz.');
        },
    });

    /* =====================================================================
       GİRİŞ
       ===================================================================== */
    const GIRIS_ILK = () => ({ gE: 'ayse@ornek.com', gS: 'ilac1234' });
    let gE = GIRIS_ILK().gE, gS = GIRIS_ILK().gS, gGoster = false, gHata = {}, gGenel = '', gYuk = false, gDeneme = 0, jeton = 0;

    K.ekran('giris', {
        ciz() {
            const genel = (gGenel === BAGLANTI && !K.s.cevrimdisi ? '' : gGenel) || (K.s.cevrimdisi ? 'İnternet yok. Giriş için bağlantı gerekir. Hesapsız devam edebilirsiniz.' : '');
            return P.ust('Giriş yap', { geri: K.yigin.length > 1, alt: 'Hesabınızla girince aile takibi ve bulut eşitlemesi açılır.' })
                + '<div class="bosluk"></div>' + (genel ? P.serit('bulutkapali', genel) : '')
                + `<div class="gr-govde" style="padding-top:8px">
                    ${P.alan('E-posta', 'gr-eposta', gE, { g: 'gr-g-eposta', kip: 'email', yer: 'ad@ornek.com', hata: gHata.eposta, enter: 'gr-gonder' })}
                    ${sifreAlani({ id: 'gr-sifre', etiket: 'Şifre', deger: gS, goster: gGoster, hata: gHata.sifre, g: 'gr-g-sifre', enter: 'gr-gonder' })}
                    <div class="gr-unuttum">${P.dugme('Şifremi unuttum', { tur: 'metin', e: 'gr-unuttum' })}</div>
                    ${yukDugme(gYuk ? 'Giriş yapılıyor' : 'Giriş yap', gYuk, 'gr-gonder')}
                    <div class="gr-veya" role="separator">veya</div>
                    ${P.dugme('Google ile giriş yap', { tur: 'ikincil', e: 'gr-google', sinif: 'tam', ikon: 'google' })}
                    <div style="height:8px"></div>
                    ${P.dugme('Hesapsız devam et', { tur: 'metin', e: 'gr-misafir', sinif: 'tam' })}
                    <p class="gr-not">Verileriniz yalnız bu telefonda kalır. Aile takibi ve bulut eşitlemesi kapalı olur.</p>
                    <div class="gr-alt-satir"><span>Hesabınız yok mu?</span>${P.dugme('Hesap aç', { tur: 'metin', e: 'gr-kayda' })}</div>
                </div><div class="gr-sonbosluk"></div>`;
        },
        kapandi() { jeton++; gYuk = false; gHata = {}; gGenel = ''; gDeneme = 0; },
    });

    const girisYap = (hesap, metin) => {
        K.s.kullanici = { ad: hesap.ad, eposta: hesap.eposta, tel: K.s.kullanici.tel || '', misafir: false };
        /* Bulut açıkken kapatılan oturumun verisi aynı hesapla girince geri gelir; başka hesap boş başlar */
        const geldi = K.hesapVerisi && K.hesapVerisi.geriYukle(hesap.eposta);
        girisBitti(metin || `Hoş geldiniz, ${adBas(hesap.ad)}.${geldi ? ' Verileriniz hesabınızdan geri yüklendi.' : ''}`);
    };

    K.eylem({
        'gr-g-eposta': v => { gE = v; if (gHata.eposta) { delete gHata.eposta; K.ciz(); } },
        'gr-g-sifre': v => { gS = v; if (gHata.sifre) { delete gHata.sifre; K.ciz(); } },
        'gr-goster': () => { gGoster = !gGoster; kGoster = gGoster; K.ciz(); },
        'gr-kayda': () => K.degistir('kayit'),
        'gr-gonder': () => {
            if (gYuk) return;
            const e = gE.trim().toLowerCase(); gHata = {}; gGenel = '';
            if (!e) gHata.eposta = 'E-posta adresinizi yazın.';
            else if (!EPOSTA.test(e)) gHata.eposta = 'E-posta adresi geçerli görünmüyor. Örnek: ad@ornek.com';
            if (!gS) gHata.sifre = 'Şifrenizi yazın.';
            if (Object.keys(gHata).length) { K.ciz(); odakla(); return; }
            if (K.s.cevrimdisi) { gGenel = BAGLANTI; K.ciz(); return; }
            if (gDeneme >= 4) { gGenel = 'Çok fazla başarısız deneme. Lütfen daha sonra tekrar deneyin.'; K.ciz(); return; }
            const j = ++jeton; gYuk = true; K.ciz();
            setTimeout(() => {
                if (j !== jeton) return;
                gYuk = false;
                const h = hesaplar().find(x => x.eposta === e);
                if (!h) { gHata.eposta = 'Bu e-posta ile kayıtlı hesap bulunamadı. Aşağıdan hesap açabilirsiniz.'; K.ciz(); odakla(); return; }
                if (h.h !== hash(gS)) { gDeneme++; gHata.sifre = 'Yanlış şifre. Tekrar deneyin ya da şifrenizi sıfırlayın.'; K.ciz(); odakla(); return; }
                girisYap(h);
            }, 900);
        },
        'gr-unuttum': () => {
            const e = gE.trim().toLowerCase(); gHata = {}; gGenel = '';
            if (!e || !EPOSTA.test(e)) { gHata.eposta = e ? 'E-posta adresi geçerli görünmüyor.' : 'Sıfırlama bağlantısı için önce e-posta adresinizi yazın.'; K.ciz(); odakla(); return; }
            if (K.s.cevrimdisi) { gGenel = BAGLANTI; K.ciz(); return; }
            K.ciz();
            K.bilgi('Bağlantı gönderildi', `Şifre sıfırlama bağlantısını ${e} adresine gönderdik. Gelmezse istenmeyen klasörüne de bakın.`);
        },
        'gr-misafir': () => {
            K.s.kullanici = { ad: '', eposta: '', tel: '', misafir: true }; K.s.ayar.bulut = false;
            girisBitti('Hesapsız devam ediyorsunuz. Verileriniz bu telefonda kalır.');
        },
        'gr-google': () => {
            if (gYuk || kYuk) return;
            const kayitta = K.tepe().ad === 'kayit';
            if (kayitta && !kayitDogrula(true)) { K.ciz(); odakla(); return; }
            if (K.s.cevrimdisi) { if (kayitta) kGenel = BAGLANTI; else gGenel = BAGLANTI; K.ciz(); return; }
            K.sheet({
                baslik: 'Hesap seçin',
                icerik: `<p>Google ile devam etmek için bir hesap seçin.</p>${P.grup([
                    P.satir({ on: P.avatar('Ayşe Yılmaz', 44), ad: 'Ayşe Yılmaz', alt: 'ayse@ornek.com', e: 'gr-google-sec', x: 'ayse', ok: false }),
                    P.satir({ on: P.avatar('Mehmet Kaya', 44), ad: 'Mehmet Kaya', alt: 'mehmet@ornek.com', e: 'gr-google-sec', x: 'mehmet', ok: false }),
                ])}`,
                alt: P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat', sinif: 'tam' }),
            });
        },
        'gr-google-sec': x => {
            const h = x === 'ayse' ? { ad: 'Ayşe Yılmaz', eposta: 'ayse@ornek.com' } : { ad: 'Mehmet Kaya', eposta: 'mehmet@ornek.com' };
            const kayitta = K.tepe().ad === 'kayit';
            K.sheetKapat(true);
            const j = ++jeton; if (kayitta) kYuk = true; else gYuk = true; K.ciz();
            setTimeout(() => {
                if (j !== jeton) return;
                gYuk = false; kYuk = false;
                if (kayitta) { K.s.ayar.bulut = riza.bulut; K.s.ayar.yz = riza.yz; }
                girisYap(h, kayitta ? 'Hesabınız açıldı. Hoş geldiniz, ' + adBas(h.ad) + '.' : undefined);
            }, 800);
        },
    });

    /* =====================================================================
       KAYIT
       ===================================================================== */
    let kAd = '', kE = '', kS = '', kGoster = false, kHata = {}, kGenel = '', kYuk = false;
    const riza = { sart: false, kvkk: false, yz: false, bulut: false };
    /* Kayıt formu ve rızalar her açılışta boş ve işaretsiz başlar; demo sıfırlanınca da temizlenir */
    const kayitTemizle = () => { kAd = ''; kE = ''; kS = ''; kGoster = false; kHata = {}; kGenel = ''; kYuk = false; Object.keys(riza).forEach(x => { riza[x] = false; }); };
    K.sifirlaninca = (K.sifirlaninca || []).concat(() => {
        jeton++; kayitTemizle();
        gE = GIRIS_ILK().gE; gS = GIRIS_ILK().gS; gGoster = false; gHata = {}; gGenel = ''; gYuk = false; gDeneme = 0;
        denemeDurdur(); acilis = false; gosterilen = null; sonAdimMs = 0; plan = 'yillik';
    });

    const gucHesapla = s => {
        if (!s) return { n: 0, ad: '', ipucu: 'En az 6 karakter yazın.' };
        if (s.length < 6) return { n: 0, ad: 'Çok kısa', ipucu: `${6 - s.length} karakter daha gerekli.` };
        const kucuk = /[a-zçğıöşü]/.test(s), buyuk = /[A-ZÇĞİÖŞÜ]/.test(s), rakam = /\d/.test(s), simge = /[^\p{L}\d]/u.test(s);
        let n = 1;
        if (s.length >= 8 && rakam && (kucuk || buyuk)) n = 2;
        if (s.length >= 10 && rakam && kucuk && buyuk) n = 3;
        if (s.length >= 12 && n === 3 && simge) n = 4;
        return { n, ad: ['', 'Zayıf', 'Orta', 'İyi', 'Güçlü'][n], ipucu: ['', 'Kabul edilir. 8 karakter ve rakam eklerseniz daha iyi olur.', 'Büyük harf ve 10 karakter ekleyin.', 'Bir simge ve 12 karakter eklerseniz güçlü olur.', 'Tahmin etmesi zor bir şifre.'][n] };
    };
    const gucHtml = s => { const g = gucHesapla(s); return `<div class="gr-guc" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= g.n ? 'd' : ''}"></i>`).join('')}</div><p class="gr-guc-yazi">${g.ad ? `<b>${g.ad}.</b> ` : ''}${g.ipucu}</p>`; };

    /* tum: Google ile kayıtta yalnız onaylar denetlenir */
    const kayitDogrula = tum => {
        const e = kE.trim().toLowerCase(); kHata = {}; kGenel = '';
        if (!riza.sart) kHata.sart = 'Devam etmek için kullanım şartlarını kabul etmelisiniz.';
        if (!riza.kvkk) kHata.kvkk = 'Devam etmek için aydınlatma metnini okuduğunuzu onaylayın.';
        if (!tum) {
            if (!kAd.trim()) kHata.ad = 'Adınızı ve soyadınızı yazın.';
            if (!e) kHata.eposta = 'E-posta adresinizi yazın.';
            else if (!EPOSTA.test(e)) kHata.eposta = 'E-posta adresi geçerli görünmüyor. Örnek: ad@ornek.com';
            else if (hesaplar().some(h => h.eposta === e)) kHata.eposta = 'Bu e-posta adresi zaten kullanılıyor. Giriş yapmayı deneyin.';
            if (!kS) kHata.sifre = 'Bir şifre belirleyin.';
            else if (kS.length < 6) kHata.sifre = 'Şifre en az 6 karakter olmalı.';
        }
        return !Object.keys(kHata).length;
    };

    const rizaSatir = (x, ad, alt, zorunlu, oku) => `<div class="gr-riza ${kHata[x] ? 'hatali' : ''}"><button class="gr-riza-ana" role="checkbox" aria-checked="${riza[x]}" data-e="gr-riza" data-x="${x}" ${kHata[x] ? `aria-describedby="gr-h-${x}"` : ''}>${P.goz(riza[x] ? 'dolu' : 'bos')}<span class="orta"><span class="etiket">${zorunlu ? 'Zorunlu' : 'İsteğe bağlı'}</span><span class="ad">${kac(ad)}</span><span class="alt-yazi">${kac(alt)}</span></span></button>${oku ? `<div class="gr-riza-oku">${P.dugme('Metni oku', { tur: 'metin', e: 'gr-metin', x: oku, sinif: 'kucuk' })}</div>` : ''}${kHata[x] ? `<div class="hata" id="gr-h-${x}" role="alert">${kac(kHata[x])}</div>` : ''}</div>`;

    K.ekran('kayit', {
        ciz() {
            const genel = (kGenel === BAGLANTI && !K.s.cevrimdisi ? '' : kGenel) || (K.s.cevrimdisi ? 'İnternet yok. Hesap açmak için bağlantı gerekir.' : '');
            return P.ust('Hesap aç', { geri: K.yigin.length > 1, alt: 'Verilerinizi hesabınızda saklayın, yakınlarınızla paylaşın.' })
                + '<div class="bosluk"></div>' + (genel ? P.serit('bulutkapali', genel) : '')
                + `<div class="gr-govde" style="padding-top:8px">
                    ${P.alan('Ad soyad', 'gr-ad', kAd, { g: 'gr-k-ad', yer: 'Adınız Soyadınız', hata: kHata.ad })}
                    ${P.alan('E-posta', 'gr-keposta', kE, { g: 'gr-k-eposta', kip: 'email', yer: 'ad@ornek.com', hata: kHata.eposta })}
                    ${sifreAlani({ id: 'gr-ksifre', etiket: 'Şifre', deger: kS, goster: kGoster, hata: kHata.sifre, g: 'gr-k-sifre', alt: `<div id="gr-guc" aria-live="polite">${gucHtml(kS)}</div>` })}
                </div>`
                + P.bolum('Onaylar', '', 'Hesap açmak için ilk ikisi gerekir.')
                + P.grup([
                    rizaSatir('sart', 'Kullanım şartlarını kabul ediyorum', 'Uygulamanın nasıl kullanılacağını ve sınırlarını okudum.', true, 'sart'),
                    rizaSatir('kvkk', 'Aydınlatma metnini okudum', 'KVKK kapsamında verilerimin nasıl işlendiğini öğrendim.', true, 'kvkk'),
                ])
                + P.bolum('İsteğe bağlı izinler', '', 'Bunlar olmadan da hesap açabilirsiniz. Ayarlar’dan istediğiniz zaman geri alırsınız.')
                + P.grup([
                    rizaSatir('yz', 'Yapay zekâ özelliklerine açık rızam var', 'Kutu fotoğrafı ve ilaç listeniz, bu özellikleri kullandığınız anda yapay zekâ hizmetine gönderilir.', false),
                    rizaSatir('bulut', 'Bulut eşitlemesine izin veriyorum', 'İlaç ve doz kayıtlarım hesabımda saklanır. Bağlı yakınlarım izin verdiğim bilgileri görür.', false),
                ])
                + `<div class="gr-govde">${yukDugme(kYuk ? 'Hesap açılıyor' : 'Hesap aç', kYuk, 'gr-kayit-gonder')}
                    <div class="gr-veya" role="separator">veya</div>
                    ${P.dugme('Google ile hesap aç', { tur: 'ikincil', e: 'gr-google', sinif: 'tam', ikon: 'google' })}
                    <div class="gr-alt-satir"><span>Hesabınız var mı?</span>${P.dugme('Giriş yap', { tur: 'metin', e: 'gr-girise' })}</div>
                </div><div class="gr-sonbosluk"></div>`;
        },
        kapandi() { jeton++; kayitTemizle(); },
    });

    K.eylem({
        'gr-k-ad': v => { kAd = v; if (kHata.ad) { delete kHata.ad; K.ciz(); } },
        'gr-k-eposta': v => { kE = v; if (kHata.eposta) { delete kHata.eposta; K.ciz(); } },
        'gr-k-sifre': v => {
            kS = v;
            if (kHata.sifre && v.length >= 6) { delete kHata.sifre; K.ciz(); return; }
            const g = document.getElementById('gr-guc'); if (g) g.innerHTML = gucHtml(v);
        },
        'gr-girise': () => K.degistir('giris'),
        'gr-riza': x => { riza[x] = !riza[x]; if (riza[x]) delete kHata[x]; K.ciz(); },
        'gr-metin': x => K.sheet(x === 'sart'
            ? { baslik: 'Kullanım şartları, özet', icerik: '<p>İlaç Hatırlatıcı bir hatırlatma ve kayıt aracıdır. Tıbbi tavsiye, teşhis ya da tedavi önerisi vermez; ilaç kararlarınız için doktorunuza ya da eczacınıza danışın.</p><p>Alarmların çalışması telefonunuzun izinlerine, sesine ve pil ayarlarına bağlıdır.</p><p>Hesabınızın güvenliği için şifrenizi başkasıyla paylaşmayın.</p>', alt: P.dugme('Anladım', { e: 'sheet-kapat', sinif: 'tam' }) }
            : { baslik: 'Aydınlatma metni, özet', icerik: '<p>İşlenen veriler: adınız, e-posta adresiniz, ilaç ve doz kayıtlarınız.</p><p>Amaç: hatırlatma, hesap yönetimi ve yetki verdiğiniz yakınlarınızla paylaşım.</p><p>Haklarınız: verilerinize erişmek, düzeltmek ve silinmesini istemek (KVKK madde 11).</p><p>Sağlık verisi özel nitelikli veridir. Bulut eşitlemesi ve yapay zekâ için ayrı rıza istenir; bu rızalar isteğe bağlıdır.</p>', alt: P.dugme('Anladım', { e: 'sheet-kapat', sinif: 'tam' }) }),
        'gr-kayit-gonder': () => {
            if (kYuk) return;
            if (!kayitDogrula(false)) { K.ciz(); odakla(); return; }
            if (K.s.cevrimdisi) { kGenel = BAGLANTI; K.ciz(); return; }
            const e = kE.trim().toLowerCase(), j = ++jeton; kYuk = true; K.ciz();
            setTimeout(() => {
                if (j !== jeton) return;
                kYuk = false;
                const h = { eposta: e, ad: kAd.trim(), h: hash(kS) };
                hesaplar().push(h);
                K.s.ayar.bulut = riza.bulut; K.s.ayar.yz = riza.yz;
                girisYap(h, `Hesabınız açıldı. Hoş geldiniz, ${adBas(h.ad)}.`);
            }, 900);
        },
    });

    /* =====================================================================
       PREMIUM
       ===================================================================== */
    let plan = 'yillik';
    const PLANLAR = [
        ['aylik', 'Aylık', '', '₺49,99'],
        ['yillik', 'Yıllık', 'Ayda yaklaşık ₺29,17', '₺349,99'],
        ['omur', 'Ömür boyu', 'Tek ödeme', '₺499,99'],
    ];
    const DIPNOT = {
        aylik: 'Aylık plan her ay otomatik yenilenir. İstediğiniz zaman iptal edebilirsiniz.',
        yillik: 'Yıllık plan her yıl otomatik yenilenir. İstediğiniz zaman iptal edebilirsiniz. On iki ay aylık ödemeye göre ₺249,89 daha az.',
        omur: 'Tek seferlik ödemedir. Yenilenmez, iptal edilecek bir abonelik olmaz.',
    };
    const UCRETSIZ = [
        ['hap', 'Sınırsız ilaç', 'Kaç ilaç ekleyebileceğinizin sınırı yok.'],
        ['zil', 'Alarm ve hatırlatmalar', 'İlaç saatinde alarm, erteleme ve atlama.'],
        ['takvim', 'Doz takibi', 'Aldığınız ve atladığınız dozların kaydı.'],
    ];
    const PREMIUM = [
        ['zil', 'Gelişmiş hatırlatmalar', ''],
        ['grafik', 'Detaylı istatistikler', 'Uyum raporu ve eğilimler'],
        ['arama', 'Yapay zekâ destekli ilaç arama', ''],
        ['bulut', 'Bulut eşitlemesi', 'Kayıtlarınız hesabınızda saklanır'],
        ['kalkan', 'Reklamsız deneyim', ''],
        ['belge', 'Kullanma talimatı özeti', 'İlacın kullanma talimatını kısaca okuyun'],
        ['etkilesim', 'İlaç etkileşimi uyarıları', 'Birlikte kullanımda uyarı. Doktorunuza ya da eczacınıza sorun.'],
    ];

    K.ekran('premium', {
        altli: true,
        ciz() {
            const aktif = !!K.s.premium, misafir = K.s.kullanici.misafir;
            return P.ust('Premium', { alt: aktif ? 'Premium üyesiniz.' : 'Ücretsiz plan eksiksiz çalışır. Premium yalnız ek özellikler getirir.' })
                + (aktif ? P.serit('tik', 'Aşağıdaki özelliklerin hepsi açık.', { tur: 'basari' }) : '')
                + (!aktif && misafir ? P.serit('kisi', 'Premium bir hesaba bağlanır. Satın alma açılınca giriş gerekecek.', { tur: 'bilgi', e: 'git', x: 'kayit', dugme: 'Hesap aç' }) : '')
                + (K.s.cevrimdisi ? P.serit('bulutkapali', 'İnternet yok. Haber isteği bağlanınca gider.', { tur: 'bilgi' }) : '')
                + P.bolum('Her zaman ücretsiz')
                + P.grup(UCRETSIZ.map(([i, ad, alt]) => P.satir({ on: P.goz('dolu', 28), ad, alt, ok: false })))
                + P.bolum('Premium ile eklenenler')
                + P.grup(PREMIUM.map(([i, ad, alt]) => P.satir({ ikon: i, ad, alt, ok: false })))
                + (aktif ? '' : P.bolum('Plan seçin')
                    + P.secenekler(PLANLAR.map(([x, ad, alt, f]) => [x, ad, alt, `<span class="gr-fiyat">${f}</span>`]), plan, 'gr-plan')
                    + `<p class="gr-dipnot" aria-live="polite">${DIPNOT[plan]}</p>`
                    + `<div class="ic" style="margin-top:14px">${P.dugme('Satın alımları geri yükle', { tur: 'metin', e: 'gr-geriyukle', sinif: 'tam' })}</div>`)
                + '<div class="gr-sonbosluk"></div>';
        },
        alt() {
            if (K.s.premium) return P.dugme('Tamam', { e: 'geri', sinif: 'tam buyuk' });
            return K.s.premiumHaber
                ? `<div class="gr-alt"><p class="gr-alt-not">Satın alma açılınca size haber vereceğiz.</p>${P.dugme('Haber isteğini kaldır', { tur: 'ikincil', e: 'gr-haber', sinif: 'tam' })}</div>`
                : `<div class="gr-alt"><p class="gr-alt-not">Satın alma yakında açılacak.</p>${P.dugme('Açılınca haber ver', { e: 'gr-haber', sinif: 'tam buyuk' })}</div>`;
        },
    });

    K.eylem({
        'gr-plan': x => { plan = x; K.ciz(); },
        'gr-haber': () => {
            if (K.s.cevrimdisi) { K.snack('İnternet yok. Bağlanınca yeniden deneyin.'); return; }
            K.s.premiumHaber = !K.s.premiumHaber; K.yenile();
            K.snack(K.s.premiumHaber ? (K.s.izin.bildirim ? 'Satın alma açılınca size bildirim göndereceğiz.' : 'Kaydedildi. Bildirim izni kapalı olduğu için haber ulaşmayabilir.') : 'Haber isteği kaldırıldı.');
        },
        'gr-geriyukle': () => {
            if (K.s.cevrimdisi) { K.snack('İnternet yok. Bağlanınca yeniden deneyin.'); return; }
            K.bilgi('Geri yüklenecek satın alım yok', 'Bu hesapta daha önce yapılmış bir Premium satın alımı bulunamadı.');
        },
    });
})();
