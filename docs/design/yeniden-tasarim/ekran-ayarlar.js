/* Ayarlar, izinler ve alarm testi, seslendirme, güvenlik (PIN), tıbbi kimlik, hesap.
   Eylem öneki: ay-. Bütün ayarlar K.s.ayar içinde durur ve motor tarafından okunur. */
(function () {
    const K = window.K, P = window.P, kac = K.kac;
    const SURUM = '2.5.1', SURUM_KODU = 95;

    document.head.insertAdjacentHTML('beforeend', `<style>
    .ay-durum { margin: 0 16px 4px; background: var(--yuzey); border-radius: 24px; padding: 18px 16px 16px; display: grid; gap: 12px; }
    .ay-d-ust { display: flex; gap: 14px; align-items: center; }
    .ay-d-ikon { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; flex: none; background: var(--basari-zemin); color: var(--basari); }
    .ay-durum.uyari .ay-d-ikon { background: var(--uyari-zemin); color: var(--uyari); }
    .ay-durum.hata .ay-d-ikon { background: var(--tehlike-zemin); color: var(--tehlike); }
    .ay-durum.notr .ay-d-ikon { background: var(--yuzey2); color: var(--murekkep2); }
    .ay-d-soru { font-size: var(--y15); color: var(--murekkep2); font-weight: 600; }
    .ay-d-yanit { font-size: var(--y22); font-weight: 800; line-height: 1.2; text-wrap: balance; }
    .ay-d-satir { display: flex; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 14px; background: var(--yuzey2); font-size: var(--y15); line-height: 1.35; }
    .ay-d-satir > svg { color: var(--murekkep2); }
    .ay-d-satir .orta { flex: 1; min-width: 0; }
    .ay-d-satir b { font-size: var(--y17); }
    .ay-d-satir.eksik { background: var(--uyari-zemin); color: var(--uyari); font-weight: 600; }
    .ay-d-satir.eksik > svg { color: inherit; }
    .ay-d-satir.eksik.hata { background: var(--tehlike-zemin); color: var(--tehlike); }
    .ay-d-satir .dugme { flex: none; min-height: 48px; }
    .ay-paletler { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .ay-palet { display: grid; gap: 7px; justify-items: center; align-content: start; padding: 8px 6px 10px; border-radius: 16px; box-shadow: inset 0 0 0 1.5px var(--cizgi); position: relative; min-height: var(--dokun); text-align: center; }
    .ay-palet[aria-checked='true'] { box-shadow: inset 0 0 0 3px var(--vurgu); background: var(--vurgu-zemin); }
    .ay-pv { width: 100%; border-radius: 11px; padding: 5px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; background: var(--pk); }
    .ay-pv i { height: 30px; border-radius: 7px; background: var(--pg); display: grid; place-items: center; }
    .ay-pv i.k { background: var(--pk2); }
    .ay-palet b { font-size: var(--y14); font-weight: 700; line-height: 1.2; }
    .ay-tik { position: absolute; top: -6px; right: -6px; width: 26px; height: 26px; border-radius: 50%; background: var(--vurgu); color: var(--vurgu-ustu); display: grid; place-items: center; box-shadow: 0 0 0 3px var(--yuzey); }
    .ay-yazi { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .ay-yazi button { min-height: calc(var(--dokun) + 12px); border-radius: 14px; box-shadow: inset 0 0 0 1.5px var(--cizgi); display: grid; justify-items: center; align-content: center; gap: 3px; padding: 8px 4px; text-align: center; }
    .ay-yazi button[aria-checked='true'] { box-shadow: inset 0 0 0 3px var(--vurgu); background: var(--vurgu-zemin); }
    .ay-yazi .aa { font-weight: 800; line-height: 1; }
    .ay-yazi small { font-size: min(var(--y14), 15px); color: var(--murekkep2); line-height: 1.2; }
    .ay-etiket-k { font-weight: 700; font-size: var(--y15); margin: 6px 0 10px; }
    .ay-sheet-bolum { padding: 0 22px; }
    .ay-sheet-bolum h3 { font-size: var(--y17); margin: 14px 0 2px; }
    .ay-sheet-bolum p { color: var(--murekkep2); }
    .sheet.ay-dlg { left: 22px; right: 22px; bottom: auto; top: 50%; transform: translateY(-50%); border-radius: 28px; max-height: 80%; background: var(--yuzey); box-shadow: 0 18px 50px rgba(0, 0, 0, 0.45); animation: ayBelir 0.18s; }
    @keyframes ayBelir { from { opacity: 0; transform: translateY(-46%) scale(0.96); } }
    .ay-dlg .sheet-ic { order: 1; padding: 28px 0 0; }
    .ay-dlg .sheet-bas { order: 2; padding: 14px 26px 4px; justify-content: center; }
    .ay-dlg .sheet-bas h2 { font-size: var(--y19); text-align: center; padding-top: 0; font-weight: 600; line-height: 1.3; }
    .ay-dlg .sheet-alt { order: 3; padding: 14px 24px 24px; }
    .ay-dlg-ikon { width: 60px; height: 60px; margin: 0 auto; border-radius: 50%; background: var(--vurgu-zemin); color: var(--vurgu-yazi); display: grid; place-items: center; }
    .ay-izin { display: flex; gap: 14px; align-items: flex-start; padding: 16px; }
    .ay-izin + .ay-izin { border-top: 1px solid var(--cizgi); }
    .ay-izin .orta { flex: 1; min-width: 0; }
    .ay-izin .ad { font-size: var(--y17); font-weight: 700; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; line-height: 1.3; }
    .ay-izin p { color: var(--murekkep2); font-size: var(--y15); margin-top: 4px; }
    .ay-sayac-kart { margin: 0 16px; background: var(--yuzey); border-radius: 20px; padding: 20px 16px; display: grid; gap: 12px; text-align: center; }
    .ay-sayac { font-size: calc(68px * min(var(--o), 1.2)); font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
    .ay-iz { height: 10px; border-radius: 99px; background: var(--yuzey2); overflow: hidden; }
    .ay-iz i { display: block; height: 100%; background: var(--vurgu); border-radius: 99px; }
    .ay-adimlar { list-style: none; margin: 0 16px; padding: 0; display: grid; gap: 10px; }
    .ay-adimlar li { display: flex; gap: 12px; align-items: flex-start; background: var(--yuzey); border-radius: 16px; padding: 12px 12px 12px 14px; }
    .ay-no { width: 30px; height: 30px; border-radius: 50%; background: var(--vurgu); color: var(--vurgu-ustu); display: grid; place-items: center; font-weight: 800; flex: none; font-size: 15px; margin-top: 2px; }
    .ay-adimlar .orta { flex: 1; min-width: 0; display: grid; gap: 10px; }
    .ay-cumle { margin: 0 16px 12px; padding: 16px 18px; border-radius: 20px; background: var(--vurgu-zemin); font-size: var(--y19); font-weight: 600; line-height: 1.4; }
    .ay-cumle small { display: block; margin-top: 8px; font-size: var(--y14); font-weight: 400; color: var(--murekkep2); }
    .ay-pin-bilgi { min-height: 60px; text-align: center; padding: 0 28px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--uyari); font-weight: 600; font-size: var(--y15); line-height: 1.35; }
    .ay-kimlik { margin: 0 16px; background: var(--yuzey); border-radius: 20px; overflow: hidden; box-shadow: 0 0 0 2px var(--tehlike-dolgu); }
    .ay-k-bant { background: var(--tehlike-dolgu); color: #fff; padding: 10px 16px; font-size: var(--y14); font-weight: 800; letter-spacing: 0.06em; display: flex; align-items: center; gap: 8px; }
    .ay-k-ic { padding: 16px; display: grid; gap: 14px; }
    .ay-k-ad { font-size: var(--y22); font-weight: 800; line-height: 1.2; overflow-wrap: anywhere; }
    .ay-k-ust { display: flex; gap: 14px; align-items: center; justify-content: space-between; }
    .ay-kan { min-width: 84px; padding: 8px 12px 10px; border-radius: 16px; background: var(--yuzey2); color: var(--murekkep); text-align: center; flex: none; }
    .ay-kan small { display: block; font-size: var(--y12); font-weight: 700; }
    .ay-kan b { display: block; font-size: calc(28px * min(var(--o), 1.25)); font-weight: 800; line-height: 1.1; white-space: nowrap; }
    .ay-k-baslik { font-size: var(--y14); font-weight: 700; color: var(--murekkep2); margin-bottom: 6px; }
    .ay-k-etiketler { display: flex; flex-wrap: wrap; gap: 6px; }
    .ay-k-etiket { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 99px; background: var(--tehlike-zemin); color: var(--tehlike); font-weight: 700; font-size: var(--y15); }
    .ay-k-yok { color: var(--murekkep2); font-size: var(--y15); }
    .ay-k-kisi { display: flex; align-items: center; gap: 10px; padding: 8px 0; }
    .ay-k-kisi + .ay-k-kisi { border-top: 1px solid var(--cizgi); }
    .ay-k-kisi .orta { flex: 1; min-width: 0; font-size: var(--y15); }
    .ay-k-kisi .orta b { display: block; font-size: var(--y17); }
    .ay-riza-dugme { display: grid; gap: 10px; padding: 18px 16px 20px; }
    .ay-sss details { border-top: 1px solid var(--cizgi); }
    .ay-sss summary { list-style: none; min-height: var(--dokun); padding: 14px 22px; display: flex; align-items: center; gap: 12px; font-weight: 700; cursor: pointer; line-height: 1.3; }
    .ay-sss summary::-webkit-details-marker { display: none; }
    .ay-sss summary::after { content: ''; margin-left: auto; flex: none; width: 9px; height: 9px; border-right: 2.5px solid currentColor; border-bottom: 2.5px solid currentColor; transform: rotate(45deg); transition: transform 0.15s; }
    .ay-sss details[open] summary::after { transform: rotate(-135deg); }
    .ay-sss details p { padding: 0 22px 16px; color: var(--murekkep2); }
    .ay-ara-temizle { position: absolute; right: 4px; top: 4px; width: 48px; height: 48px; display: grid; place-items: center; border-radius: 12px; color: var(--murekkep2); }
    .ay-profil { display: grid; justify-items: center; text-align: center; gap: 4px; padding: 6px 24px 8px; }
    .ay-profil h2 { font-size: var(--y22); margin-top: 8px; overflow-wrap: anywhere; }
    .ay-yedek-kutu { margin: 0 22px 12px; padding: 12px 14px; border-radius: 14px; background: var(--yuzey2); font-size: var(--y15); line-height: 1.5; }
    </style>`);

    /* ---------- Ortak yardımcılar ---------- */
    const norm = s => String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/[^a-z0-9 ]/g, ' ');
    const koyuMu = () => document.querySelector('.telefon').classList.contains('koyu');
    const aktifEkran = () => K.tepe().ad;
    const sheetAc = o => { K.snackKapat(); K.sheet(o); };
    const kisaAd = t => String(t).toLocaleLowerCase('tr');
    const D = { ara: '', uretici: 'samsung', sn: 10, kilitle: false, deneme: null, sonDeneme: null, yedekMetin: '', yedekHata: '', ad: '', adHata: '', tel: '', telHata: '', silYaz: '', siliyor: false, silHata: '' };

    const IZIN = [
        { id: 'bildirim', ad: 'Bildirimler', ikon: 'zil', kisa: 'Bildirim izni kapalı. İlaç saati gelince alarm çalmaz.', neden: 'İlaç saati geldiğinde sizi uyarmak için. Kapalıyken alarm hiç çalmaz.', soru: '“İlaç Hatırlatıcı” size bildirim göndersin mi?', ver: 'Bildirimler açıldı.', verme: 'Bildirim izni verilmedi. Alarm çalmaz.' },
        { id: 'alarm', ad: 'Tam zamanında alarm', ikon: 'saat', kisa: 'Tam zamanında alarm izni kapalı. Alarm geç çalabilir.', neden: 'Alarmın dakikası dakikasına çalması için. Kapalıyken Android alarmı birkaç dakika geciktirebilir.', soru: '“İlaç Hatırlatıcı” alarm ve hatırlatıcı kurabilsin mi?', ver: 'Alarm tam zamanında çalacak.', verme: 'İzin verilmedi. Alarm geç çalabilir.' },
        { id: 'pil', ad: 'Arka planda çalışma', ikon: 'pil', kisa: 'Pil kısıtlaması açık. Telefon alarmı geciktirebilir.', neden: 'Telefon pil tasarrufu için uygulamayı uyutmasın. Uyutursa alarm çalmayabilir.', soru: '“İlaç Hatırlatıcı” arka planda her zaman çalışabilsin mi?', ver: 'Pil kısıtlaması kalktı.', verme: 'İzin verilmedi. Telefon alarmı geciktirebilir.' },
        { id: 'tamEkran', ad: 'Tam ekran alarm', ikon: 'telefon', kisa: 'Tam ekran izni kapalı. Alarm kilit ekranında yalnız bildirim olur.', neden: 'İlaç saatinde kilit ekranını uyandırıp alarmı tam ekran göstermek için. Kapalıyken yalnız bildirim gelir.', soru: '“İlaç Hatırlatıcı” kilit ekranında tam ekran gösterebilsin mi?', ver: 'Tam ekran alarm açıldı.', verme: 'İzin verilmedi. Alarm yalnız bildirim olarak gelir.' },
    ];
    const izinSay = () => IZIN.filter(i => K.s.izin[i.id]).length;

    const gecBicim = s => { const [y, m, g] = s.split('-'); return `${g}.${m}.${y}`; };
    const telTemiz = v => String(v || '').replace(/[\s()-]/g, '');
    const telGecerli = v => /^(\+90|90|0)?\d{10}$/.test(telTemiz(v));
    const telBicim = v => { const d = telTemiz(v).replace(/^\+?90/, '').replace(/^0/, ''); return d.length === 10 ? `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : v.trim(); };
    const geceIci = dk => { const a = K.s.ayar, b = K.saatDk(a.geceBas), e = K.saatDk(a.geceBit); return b > e ? dk >= b || dk < e : dk >= b && dk < e; };
    const esitlemeYazi = () => {
        const a = K.s.ayar;
        if (!a.sonEsitleme) a.sonEsitleme = new Date(K.simdi().getTime() - 4 * 60000).toISOString();
        const d = new Date(a.sonEsitleme);
        return `${K.gunAnahtari(d) === K.bugun() ? 'bugün' : K.tarihYaz(K.gunAnahtari(d), false)} ${K.saatYaz(d)}`;
    };

    /* ---------- Rıza pencereleri ---------- */
    const RIZA = {
        yz: {
            baslik: 'Yapay zekâ özelliklerine izin veriyor musunuz?',
            ic: [['Ne gönderilir?', 'İlaç kutusu fotoğrafı ve ilaç listeniz. Yalnız bu özellikleri kullandığınız anda gönderilir.'], ['Nereye gider?', 'Uygulamanın sunucusu üzerinden yapay zekâ hizmetine. Adı ve saklama süresi gizlilik metninde yazılır.'], ['İzin vermezseniz', 'Kutu fotoğrafından ilaç tanıma ve kullanma talimatı özeti çalışmaz; ilaçlarınızı elle eklersiniz. Barkod okuma, etkileşim kontrolü ve alarmlar etkilenmez.'], ['Fikrinizi değiştirirseniz', 'Ayarlar > Veri ve gizlilik bölümünden istediğiniz an kapatabilirsiniz.']],
        },
        bulut: {
            baslik: 'Verileriniz hesabınıza kopyalansın mı?',
            ic: [['Ne kopyalanır?', 'İlaçlarınız, hatırlatma saatleriniz, doz kayıtlarınız ve yakın bağlantılarınız.'], ['Nereye gider?', 'Hesabınıza bağlı bulut deposuna. Yakınlarınız yalnız sizin izin verdiğiniz bilgileri görür.'], ['İzin vermezseniz', 'Veriler yalnız bu telefonda kalır. Yakınlarınız dozlarınızı göremez ve bildirim almaz. Alarmlar çalışmaya devam eder. Acil durum bildirimi yine de yakınlarınıza gider.'], ['Fikrinizi değiştirirseniz', 'Ayarlar > Veri ve gizlilik bölümünden istediğiniz an kapatabilirsiniz.']],
        },
    };
    let rizaSon = null;
    const rizaSor = tur => new Promise(coz => {
        const m = RIZA[tur]; let sonuc = false;
        rizaSon = v => { sonuc = v; K.sheetKapat(true); };
        sheetAc({
            baslik: m.baslik,
            icerik: `<div class="ay-sheet-bolum">${m.ic.map(([b, t]) => `<h3>${kac(b)}</h3><p>${kac(t)}</p>`).join('')}<p class="ikincil-yazi" style="margin-top:14px;font-size:var(--y14)">Bu metin demo taslağıdır; gerçek metin hukuk onayından sonra yazılır.</p></div><div class="ay-riza-dugme">${P.dugme('İzin veriyorum', { tur: 'ikincil', e: 'ay-riza', x: '1', sinif: 'tam' })}${P.dugme('İzin vermiyorum', { tur: 'ikincil', e: 'ay-riza', x: '0', sinif: 'tam' })}${P.dugme('Karar vermeden kapat', { tur: 'metin', e: 'sheet-kapat', sinif: 'tam' })}</div>`,
            dikey: true,
            kapandi: () => coz(sonuc),
        });
    });

    /* ---------- İzin isteme: Android penceresi taklidi ---------- */
    function izinIste(id) {
        const t = IZIN.find(i => i.id === id); if (!t) return;
        sheetAc({
            kilitli: true, dikey: true, baslik: t.soru,
            icerik: `<div class="ay-dlg-ikon">${P.ikon(t.ikon, 30)}</div>`,
            alt: `${P.dugme('İzin ver', { tur: 'ikincil', e: 'ay-izin-ver', x: id })}${P.dugme('İzin verme', { tur: 'ikincil', e: 'ay-izin-verme', x: id })}`,
            acildi: sh => sh.classList.add('ay-dlg'),
        });
    }

    /* ---------- Üreticiye özel pil adımları ---------- */
    const URETICI = [
        { id: 'samsung', kisa: 'Samsung', ad: 'Samsung (One UI)', ozet: 'Samsung telefonlar kullanılmayan uygulamaları uyutur. İki ayarı değiştirin.', adim: ['Ayarlar > Uygulamalar > İlaç Hatırlatıcı > Pil: “Kısıtlanmamış” seçin.', 'Ayarlar > Pil > Arka plan kullanım sınırları: “Asla uyku moduna alınmayan uygulamalar” listesine İlaç Hatırlatıcı’yı ekleyin.'] },
        { id: 'xiaomi', kisa: 'Xiaomi', ad: 'Xiaomi, Redmi, POCO (HyperOS)', ozet: 'Xiaomi, arka plandaki uygulamaları sert kapatır. Üç ayar gerekir.', adim: ['Otomatik başlatma (Auto-start): İlaç Hatırlatıcı için açın.', 'Pil tasarrufu: “Kısıtlama yok” seçin.', 'Arka planda açılır pencere göster: izin verin. Alarmın kilit ekranında açılması bunu ister.'] },
        { id: 'huawei', kisa: 'Huawei', ad: 'Huawei, Honor', ozet: 'Huawei pil yönetimi uygulamayı kapatabilir. Elle yönetime alın.', adim: ['Uygulama başlatma: İlaç Hatırlatıcı için “Elle yönet” seçin. Otomatik başlatma, ikincil başlatma ve arka planda çalışma açık olsun.', 'Pil > Pil optimizasyonu: İlaç Hatırlatıcı’yı optimize etmeyin.'] },
        { id: 'oppo', kisa: 'Oppo', ad: 'Oppo, Realme (ColorOS)', ozet: 'ColorOS arka plan etkinliğini sınırlar. İki ayara bakın.', adim: ['Otomatik başlatma: İlaç Hatırlatıcı için açın.', 'Pil: “Arka plan etkinliğine izin ver”i açın ve pil optimizasyonundan çıkarın.'] },
        { id: 'diger', kisa: 'Diğer', ad: 'Diğer (Android)', ozet: 'Çoğu telefonda tek ayar yeter.', adim: ['Ayarlar > Pil > Pil optimizasyonu: “Tüm uygulamalar” listesinde İlaç Hatırlatıcı için “Optimize etme” seçin.'] },
    ];
    function ureticiSheet() {
        sheetAc({
            baslik: 'Telefonunuza özel adımlar',
            icerik: () => {
                const u = URETICI.find(x => x.id === D.uretici);
                return `<p>Telefonunuzun markasını seçin. Bazı markalar alarmı arka planda kapatır; bu adımlar buna engel olur.</p>
                <div class="ic" style="padding-bottom:14px">${P.cipler(URETICI.map(x => [x.id, x.kisa]), D.uretici, 'ay-uretici', { ad: 'Telefon markası' })}</div>
                <div class="ay-sheet-bolum" style="padding-bottom:10px"><h3 style="margin-top:0">${kac(u.ad)}</h3><p>${kac(u.ozet)}</p></div>
                <ol class="ay-adimlar">${u.adim.map((a, i) => `<li><span class="ay-no">${i + 1}</span><span class="orta"><span>${kac(a)}</span>${P.dugme('Ayarı aç', { tur: 'ikincil', kucuk: 1, sinif: 'kucuk', e: 'demo-dis', x: 'telefonun pil ve uygulama ayarları' })}</span></li>`).join('')}</ol>
                <p class="ikincil-yazi" style="padding:14px 22px 0;font-size:var(--y14)">Menü adları telefonunuzun sürümüne göre biraz değişebilir.</p>`;
            },
            alt: P.dugme('Anladım', { e: 'sheet-kapat' }),
        });
    }

    /* ---------- Test alarmı ---------- */
    let denemeZ = null;
    const kalanSn = () => (D.deneme ? Math.max(0, (D.deneme.bit - Date.now()) / 1000) : 0);
    function denemeBaslat() {
        const iz = K.s.izin;
        if (D.deneme) return;
        if (!iz.bildirim) { K.bilgi('Test başlatılamadı', 'Bildirim izni kapalı. Önce bildirim iznini verin.'); return; }
        if (!iz.alarm) { K.bilgi('Test başlatılamadı', 'Tam zamanında alarm izni kapalı. Alarm tam zamanında çalamaz.'); return; }
        K.sesAc();
        D.deneme = { bit: Date.now() + D.sn * 1000, sn: D.sn, kilit: D.kilitle };
        clearInterval(denemeZ); denemeZ = setInterval(denemeTik, 200);
        K.ciz();
        if (D.kilitle) K.kilitle();
    }
    function denemeTik() {
        if (!D.deneme) { clearInterval(denemeZ); return; }
        const k = kalanSn();
        const s = document.querySelector('.ay-sayac'), i = document.querySelector('.ay-iz i');
        if (s) s.textContent = Math.ceil(k);
        if (i) i.style.width = `${Math.max(0, 100 - (k / D.deneme.sn) * 100)}%`;
        if (k > 0) return;
        clearInterval(denemeZ);
        const kilitli = D.deneme.kilit; D.deneme = null;
        const iz = K.s.izin;
        D.sonDeneme = { saat: K.saatYaz(K.simdi()), kilitli, sonuc: !iz.bildirim ? 'yok' : K.s.ayar.tamEkran && iz.tamEkran ? 'tam' : 'bildirim' };
        K.alarmCal([], { test: true });
        if (aktifEkran() === 'izinler') K.ciz();
    }

    /* ---------- Hesaba bağlı sağlık verisi ----------
       Bulut açıkken oturum kapanınca veri hesabın e-postasıyla saklanır, telefondan silinir.
       Aynı hesapla girince geri gelir; başka hesap boş başlar. K.s.bulutHesap demo sıfırlanınca silinir. */
    const KOPYA_ALANLARI = ['ilaclar', 'kayit', 'ertele', 'bakicilar', 'davetler', 'hastalar', 'receteler', 'vital', 'bildirimler', 'kimlik'];
    const kopya = v => JSON.parse(JSON.stringify(v));
    K.hesapVerisi = {
        sakla(eposta) { const k = {}; KOPYA_ALANLARI.forEach(a => { k[a] = kopya(K.s[a]); }); (K.s.bulutHesap = K.s.bulutHesap || {})[eposta] = k; },
        sil(eposta) { if (K.s.bulutHesap) delete K.s.bulutHesap[eposta]; },
        temizle() {
            const s = K.s;
            Object.assign(s, { ilaclar: [], kayit: {}, ertele: {}, bakicilar: [], davetler: [], hastalar: [], receteler: [], vital: [], bildirimler: [], kimlik: { kan: '', alerji: '', hastalik: '', not: '', kisiler: [] } });
            delete s.calan;
        },
        /* Telefonda hâlâ veri varsa (hesapsız kullanılmış) o korunur; true: hesabın kopyası geri geldi */
        geriYukle(eposta) {
            const k = K.s.bulutHesap && K.s.bulutHesap[eposta];
            if (!k || K.s.ilaclar.length) return false;
            KOPYA_ALANLARI.forEach(a => { K.s[a] = kopya(k[a]); });
            K.s.ayar.bulut = true; K.s.ayar.bulutKopya = true; K.sonCalma = K.simdiDk();
            return true;
        },
    };

    /* ---------- Çıkış, bulut, hesap silme ---------- */
    async function bulutKopyaSor() {
        const bos = !K.s.ilaclar.length;
        const ok = await K.onay({ baslik: 'Buluttaki eski kopya da silinsin mi?', metin: bos ? 'Telefonda ilaç görünmüyor. Buluttaki kopyayı silerseniz ilaçlarınız ve doz kayıtlarınız tamamen kaybolur ve geri getirilemez. Hesabınız kalır.' : 'Eşitleme açıkken buluta kopyalanan eski ilaç ve doz kayıtları silinir. Telefondaki kayıtlarınıza dokunulmaz.', evet: 'Kopyayı sil', hayir: 'Kalsın', yikici: true, vurguHayir: true });
        if (!ok) return;
        if (K.s.cevrimdisi) { K.bilgi('Silinemedi', 'Kopya silinemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.'); return; }
        K.hesapVerisi.sil(K.s.kullanici.eposta); K.s.ayar.bulutKopya = false; K.yenile(); K.snack('Silindi. Bulutta ilaç ve doz kaydınız kalmadı.');
    }
    async function cikisYap() {
        const u = K.s.kullanici, a = K.s.ayar;
        if (u.misafir) { K.git('giris'); return; }
        if (a.bulut && K.s.cevrimdisi) { K.bilgi('Oturum kapatılamıyor', 'Verilerinizin hesabınıza kaydedilmesi için internet gerekir. Bağlantı gelince yeniden deneyin.'); return; }
        const ok = await K.onay({
            baslik: 'Oturum kapatılsın mı?',
            metin: a.bulut ? 'Verileriniz hesabınızda saklanır. Oturumu kapatınca bu telefondan silinir ve alarmlarınız çalmaz. Aynı hesapla yeniden giriş yapınca geri gelir.' : 'Verileriniz yalnız bu telefonda duruyor. Oturumu kapatırsanız ilaçlarınız ve doz geçmişiniz silinir, alarmlarınız çalmaz.\nSilinmesin istiyorsanız önce Ayarlar > Veri ve gizlilik > Yedekle ve aktar ile yedek dosyası alın.',
            evet: 'Oturumu kapat', hayir: 'Vazgeç', yikici: !a.bulut, vurguHayir: true,
        });
        if (!ok) return;
        if (a.bulut) { a.sonEsitleme = K.simdi().toISOString(); K.hesapVerisi.sakla(u.eposta); }
        K.hesapVerisi.temizle();
        K.s.kullanici = { ad: '', eposta: '', tel: '', misafir: true };
        a.bulut = false;
        K.kaydet(); K.sekme('ayarlar'); K.git('giris');
    }
    const silGecerli = () => norm(D.silYaz).trim() === 'sil';
    function silSheet() {
        D.silYaz = ''; D.siliyor = false; D.silHata = '';
        sheetAc({
            baslik: 'Hesabımı ve verilerimi sil', kilitli: true,
            icerik: () => `${P.serit('uyari', 'Bu işlem geri alınamaz. Silinen veriler bulut yedeğinden kurtarılamaz.', { tur: 'tehlike' })}
                <div class="ay-sheet-bolum"><h3 style="margin-top:0">Silinecekler</h3>
                <ul style="display:grid;gap:6px;padding:6px 0 14px;font-size:var(--y15)">${['İlaç listeniz ve hatırlatma saatleriniz', 'Tüm doz geçmişiniz (alınan, atlanan, kaçan)', 'Reçeteleriniz ve stok kayıtlarınız', 'Yakın bağlantılarınız ve davet kodlarınız', 'Uygulama ayarlarınız', 'Giriş hesabınız (e-posta ya da Google bağlantısı)'].map(x => `<li style="display:flex;gap:10px"><span style="color:var(--tehlike)">${P.ikon('eksi', 18)}</span><span>${x}</span></li>`).join('')}</ul></div>
                <div class="ic">${P.alan('Onaylamak için aşağıya SİL yazın', 'ay-sil-yaz', D.silYaz, { g: 'ay-sil-yaz', enCok: 10, yer: 'SİL' })}</div>
                ${D.silHata ? `<div style="margin:0 16px 6px">${P.serit('uyari', D.silHata, { tur: 'tehlike' })}</div>` : ''}`,
            alt: () => `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat', kapali: D.siliyor })}${P.dugme(D.siliyor ? 'Siliniyor' : 'Kalıcı olarak sil', { tur: 'tehlike', e: 'ay-sil-onay', kapali: D.siliyor || !silGecerli() })}`,
            kapandi: () => { D.siliyor = false; },
        });
    }

    /* ---------- Yedek ---------- */
    const yedekVeri = () => { const s = K.s, ayar = { ...s.ayar }; delete ayar.pin; return { uygulama: 'ilac-hatirlatici', surum: K.SURUM, tarih: K.simdi().toISOString(), ilaclar: s.ilaclar, kayit: s.kayit, ertele: s.ertele, ayar, kimlik: s.kimlik, bakicilar: s.bakicilar, receteler: s.receteler, vital: s.vital }; };
    const yedekMetni = () => JSON.stringify(yedekVeri());
    function yedekSheet() {
        sheetAc({
            baslik: 'Yedekle ve aktar', dikey: true,
            icerik: `<p>Yedek; ilaçlarınızı, hatırlatma saatlerinizi, doz kayıtlarınızı ve ayarlarınızı içerir. PIN yedeğe girmez.</p><div class="ay-yedek-kutu"><b>${K.s.ilaclar.length}</b> ilaç, <b>${Object.keys(K.s.kayit).length}</b> doz kaydı, <b>${K.s.bakicilar.length}</b> yakın</div><p style="padding-top:0">Yedeği güvenli bir yerde saklayın: ilaç bilgileriniz içinde yazılıdır.</p>`,
            alt: `${P.dugme('Panoya kopyala', { e: 'ay-yedek-kopya', ikon: 'kopya' })}${P.dugme('Dosya olarak kaydet', { tur: 'ikincil', e: 'ay-yedek-dosya', ikon: 'indir' })}${P.dugme('Kapat', { tur: 'metin', e: 'sheet-kapat' })}`,
        });
    }
    function geriYukleSheet() {
        sheetAc({
            baslik: 'Yedekten geri yükle', dikey: true,
            icerik: () => `<p>Daha önce aldığınız yedeği aşağıya yapıştırın ya da dosyadan seçin. Mevcut verileriniz yedekle değiştirilir.</p>
                <div class="ic">${P.alan('Yedek metni', 'ay-yedek', D.yedekMetin, { cok: true, g: 'ay-yedek-g', yer: 'Yedek metnini buraya yapıştırın', hata: D.yedekHata })}</div>
                <div class="ic" style="display:grid;gap:10px;padding-bottom:10px">${P.dugme('Panodan yapıştır', { tur: 'ikincil', e: 'ay-yedek-yapistir', ikon: 'kopya', sinif: 'tam' })}<label class="dugme ikincil tam" style="cursor:pointer">${P.ikon('yukle', 22)}<span>Dosyadan seç</span><input id="ay-dosya" type="file" accept=".json,application/json" style="display:none"></label></div>`,
            alt: `${P.dugme('Geri yükle', { e: 'ay-yedek-yukle', kapali: !D.yedekMetin.trim() })}${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}`,
        });
    }
    document.addEventListener('change', ev => {
        if (!ev.target || ev.target.id !== 'ay-dosya' || !ev.target.files[0]) return;
        const f = ev.target.files[0], r = new FileReader();
        r.onload = () => { D.yedekMetin = String(r.result || ''); D.yedekHata = ''; K.sheetCiz(); };
        r.readAsText(f);
    });
    const indir = metin => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' }));
        a.download = `ilac-yedek-${K.bugun()}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };

    /* ---------- Soru-cevap ve hakkında ---------- */
    function sssSheet() {
        const a = K.s.ayar;
        const S = [
            ['Alarm çalmadığında ne yapmalıyım?', 'Ayarlar ekranının en üstündeki “Alarmım çalacak mı?” kutusuna bakın. Eksik izin varsa orada görünür; “Düzelt” ile verin. Sonra pil kısıtlamasını kapatın ve “Test alarmını çal” ile gerçekten çaldığını görün.'],
            ['Verilerim bulutta saklanıyor mu?', a.bulut ? 'Bulut eşitlemesine izin verdiğiniz için ilaç ve doz bilgileriniz hesabınıza kopyalanıyor. İstediğiniz an Ayarlar > Veri ve gizlilik bölümünden kapatabilirsiniz.' : 'Hayır. Bulut eşitlemesi kapalı, ilaç ve doz bilgileriniz yalnız bu telefonda duruyor. Eşitlemeyi açarsanız hesabınıza kopyalanır; bunun için giriş yapmış olmanız gerekir.'],
            ['Alarmı yanıtlamazsam ne olur?', `Alarm ${a.erteleDk} dakika sonra yeniden çalar; en çok ${a.erteleMax} kez. Doz saatinden bir saat sonra hâlâ işaretlenmediyse “kaçtı” sayılır ve Bugün ekranında görünür.`],
            ['Dozu kaçırırsam ne yapmalıyım?', 'Uygulama bu kararı veremez. İlacın kullanma talimatındaki “Almayı unutursanız” bölümüne bakın ya da doktorunuza ya da eczacınıza sorun. Unutulan dozu kapatmak için kendi kararınızla iki dozu birlikte almayın.'],
            ['İlaç adı kilit ekranında görünür mü?', 'Varsayılan olarak görünür. “Hatırlatmalarda ilaç adını gizle” açıksa bildirimde ve kilit ekranında ad ve doz yazmaz.'],
            ['Bu uygulama tıbbi tavsiye verir mi?', 'Hayır. Uygulama yalnız hatırlatır ve kaydeder. Doz, ilaç değişikliği ve yan etkiler için doktorunuza ya da eczacınıza danışın. Acil durumda 112’yi arayın.'],
        ];
        sheetAc({ baslik: 'Sıkça sorulan sorular', icerik: `<div class="ay-sss">${S.map(([q, c], i) => `<details ${i === 0 ? 'open' : ''}><summary>${kac(q)}</summary><p>${kac(c)}</p></details>`).join('')}</div>`, alt: P.dugme('Anladım', { e: 'sheet-kapat' }) });
    }
    function hakkindaSheet() {
        sheetAc({
            baslik: 'Hakkında',
            icerik: `<div class="ay-profil"><span class="ay-dlg-ikon" style="width:72px;height:72px">${P.ikon('kutu', 38)}</span><h2>İlaç Hatırlatıcı</h2><p class="ikincil-yazi">Sürüm ${SURUM}</p></div>${P.grup([P.satir({ ad: 'Sürüm', sag: `${SURUM} (${SURUM_KODU})` }), P.satir({ ad: 'Platform', sag: 'Android 7 ve üstü' })])}<p style="padding-top:14px">Bu bir tasarım demosudur. Kişiler, ilaçlar ve etkileşimler örnektir, tıbbi tavsiye değildir. Kayıtlar yalnız bu tarayıcıda durur.</p>`,
            alt: P.dugme('Kapat', { e: 'sheet-kapat' }),
        });
    }

    /* ============================================================
       AYARLAR
       ============================================================ */
    const MELODI_AD = id => (K.MELODILER.find(m => m[0] === id) || K.MELODILER[0])[1];
    const SES_AD = { 30: 'düşük', 50: 'orta', 70: 'yüksek', 80: 'standart', 85: 'güçlü', 100: 'en yüksek' };
    const TEMA_AD = { acik: 'Açık', koyu: 'Koyu', sistem: 'Telefonun ayarına uy' };

    function gruplar() {
        const a = K.s.ayar, iz = K.s.izin, u = K.s.kullanici, misafir = !!u.misafir;
        const R = (o, ara) => ({ t: norm(`${o.ad} ${o.alt || ''} ${ara || ''}`), html: P.satir(o) });
        const A = (o, ara) => ({ t: norm(`${o.ad} ${o.alt || ''} ${ara || ''}`), html: P.anahtar(o) });
        const X = (ad, ara, html) => ({ t: norm(`${ad} ${ara || ''}`), html });
        const adGoster = u.ad || 'Misafir';
        const geceAlt = a.gece ? 'Bu saatlerde tam ekran alarm açılmaz, bildirim yinelenir' : a.tamEkran ? 'Alarmlar gece de tam ekran açılır' : 'Gece de yalnız bildirim gelir';
        const kolayDeger = a.yaziOlcek || 1;
        const olcek = [[1, 'Standart', 18], [1.15, 'Büyük', 22], [1.3, 'Çok büyük', 27]];
        const paletSatiri = () => {
            const koyu = koyuMu();
            return `<div class="satir-ek"><div style="font-size:var(--y17);font-weight:600">Vurgu rengi</div><div class="ikincil-yazi" style="margin:2px 0 14px">${kac(K.PALETLER[a.palet] ? K.PALETLER[a.palet].ad : 'Nane')}. Düğmeler, seçili öğeler ve halkalar bu renkte olur.</div>
            <div class="ay-paletler" role="radiogroup" aria-label="Vurgu rengi">${Object.entries(K.PALETLER).map(([id, p]) => {
                const sec = a.palet === id, hap = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.6" y="8" width="18.8" height="8" rx="4" transform="rotate(-45 12 12)" fill="var(--pa)"/></svg>`;
                return `<button class="ay-palet" role="radio" aria-checked="${sec}" aria-label="${kac(p.ad)}" data-e="ay-palet" data-x="${id}" style="--pk:${p.kapak};--pg:${p.goz};--pk2:${p.kapak2};--pa:${koyu ? p.k : p.a}"><span class="ay-pv" aria-hidden="true"><i>${hap}</i><i class="k"></i><i>${hap}</i><i></i></span><b>${kac(p.ad)}</b>${sec ? `<span class="ay-tik">${P.ikon('tik', 16)}</span>` : ''}</button>`;
            }).join('')}</div></div>`;
        };
        const yaziSatiri = () => `<div class="satir-ek"><div style="font-size:var(--y17);font-weight:600">Yazı boyutu</div><div class="ikincil-yazi" style="margin:2px 0 14px">Bütün ekranlarda geçerli olur.</div><div class="ay-yazi" role="radiogroup" aria-label="Yazı boyutu">${olcek.map(([v, ad, px]) => `<button role="radio" aria-checked="${Math.abs(kolayDeger - v) < 0.05}" data-e="ay-yazi" data-x="${v}"><span class="aa" style="font-size:${px}px">Aa</span><small>${ad}</small></button>`).join('')}</div></div>`;

        return [
            { baslik: 'Alarm ve ses', satirlar: [
                R({ ikon: 'nota', ad: 'Alarm melodisi', alt: MELODI_AD(a.melodi), e: 'ay-melodi-ac' }, 'zil sesi ses melodi'),
                R({ ikon: 'ses', ad: 'Ses seviyesi', alt: `%${a.ses}${SES_AD[a.ses] ? ' ' + SES_AD[a.ses] : ''}`, e: 'ay-ses-ac' }, 'volume gurultu'),
                A({ ikon: 'telefon', ad: 'Kilit ekranında tam ekran alarm', alt: !a.tamEkran ? 'Yalnız bildirim gelir' : iz.tamEkran ? 'İlaç vaktinde ekran uyanır' : 'Ayar açık ama telefon izni kapalı', acik: a.tamEkran, e: 'ay-tamekran' }, 'kilit ekrani uyandir'),
                R({ ikon: 'saat', ad: 'Erteleme', alt: `${a.erteleDk} dakika, en çok ${a.erteleMax} kez`, e: 'ay-erte-ac' }, 'ertele snooze sure hak'),
                A({ ikon: 'gozkapali', ad: 'Hatırlatmalarda ilaç adını gizle', alt: a.adGizle ? 'Bildirimde ve kilit ekranında ad ve doz yazmaz' : 'Bildirimde ilaç adı ve dozu görünür', acik: a.adGizle, e: 'ay-adgizle' }, 'gizlilik kilit ekrani ad doz'),
                R({ ikon: 'mikrofon', ad: 'Sesli okuma', alt: a.tts.acik ? `Açık${a.tts.ad && !a.adGizle ? ', ilaç adı okunur' : ''}` : 'Kapalı, yalnız standart alarm çalar', e: 'git', x: 'seslendirme' }, 'sesli okuma tts seslendirme konusma'),
                R({ ikon: 'pil', ad: 'Pil ve güç ayarı', alt: iz.pil ? 'Pil kısıtlaması yok' : 'Pil kısıtlaması var, alarm gecikebilir', e: 'ay-uretici-ac' }, 'batarya samsung xiaomi huawei oppo uretici'),
                R({ ikon: 'kalkan', ad: 'İzinler ve test alarmı', alt: izinSay() === 4 ? 'Dört izin de tamam' : `${izinSay()} / 4 izin tamam`, e: 'git', x: 'izinler' }, 'izin bildirim test alarm dene'),
                R({ ikon: 'zil', ad: 'Bildirim geçmişi', alt: K.s.bildirimler.some(b => !b.okundu) ? `${K.s.bildirimler.filter(b => !b.okundu).length} yeni bildirim` : 'Geçen bildirimler ve sıradaki alarmlar', e: 'git', x: 'bildirimler' }, 'bildirimler gecmis zil'),
            ] },
            { baslik: 'Günlük düzen', aciklama: 'Yeni ilaç eklerken önerilen saatler bunlara göre hesaplanır.', satirlar: [
                R({ ikon: 'gunes', ad: 'Uyanma saati', sag: `<b class="sayi">${a.uyanma}</b>`, e: 'ay-saat', x: 'uyanma' }, 'sabah'),
                R({ ikon: 'ay', ad: 'Uyku saati', sag: `<b class="sayi">${a.uyku}</b>`, e: 'ay-saat', x: 'uyku' }, 'yatis gece'),
                A({ ikon: 'sessiz', ad: 'Gece Modu', alt: geceAlt, acik: a.gece, e: 'ay-gece' }, 'sessiz saatler rahatsiz etme'),
                ...(a.gece ? [R({ ikon: 'saat', ad: 'Gece Modu başlangıcı', sag: `<b class="sayi">${a.geceBas}</b>`, e: 'ay-saat', x: 'geceBas' }, 'gece sessiz'), R({ ikon: 'saat', ad: 'Gece Modu bitişi', sag: `<b class="sayi">${a.geceBit}</b>`, e: 'ay-saat', x: 'geceBit' }, 'gece sessiz')] : []),
            ] },
            { baslik: 'Aile ve acil durum', satirlar: [
                R({ ikon: 'kisiler', ad: 'Aile takibi', alt: K.s.bakicilar.length ? `${K.s.bakicilar.length} yakınınız sizi izliyor` : 'Yakınlarınızı davet edin, dozlarınızı izlesinler', e: 'git', x: 'bakici' }, 'aile yakin davet bakici'),
                R({ ikon: 'kalp', ad: 'Acil tıbbi kimlik kartı', alt: K.s.kimlik.kan ? `Kan grubu ${K.s.kimlik.kan}${K.s.kimlik.kisiler.length ? `, ${K.s.kimlik.kisiler.length} acil kişi` : ''}` : 'Kan grubu, alerjiler ve acil durumda aranacak kişiler', e: 'git', x: 'kimlik' }, 'kan grubu alerji ice sos'),
            ] },
            { baslik: 'Görünüm', satirlar: [
                A({ ikon: 'goz', ad: 'Kolay Mod', alt: a.kolay ? 'Büyük yazı ve büyük düğmeler' : 'Standart yazı ve düğmeler', acik: a.kolay, e: 'ay-kolay' }, 'buyuk yazi basit yasli'),
                R({ ikon: a.tema === 'koyu' || (a.tema === 'sistem' && koyuMu()) ? 'ay' : 'gunes', ad: 'Tema', alt: TEMA_AD[a.tema] || 'Açık', e: 'ay-tema-ac' }, 'koyu acik karanlik gece sistem'),
                X('Vurgu rengi', 'palet renk nane okyanus lavanta kiraz orman gun batimi', paletSatiri()),
                X('Yazı boyutu', 'font punto buyuk kucuk', yaziSatiri()),
                R({ ikon: 'dil', ad: 'Uygulama dili', alt: 'Türkçe', e: 'ay-dil-ac' }, 'language english turkce'),
            ] },
            { baslik: 'Sağlık araçları', satirlar: [
                R({ ikon: 'eczane', ad: 'Nöbetçi eczaneler ve reçetelerim', alt: 'Yakındaki nöbetçi eczaneler ve reçete yenileme takibi', e: 'git', x: 'eczane' }, 'recete'),
                R({ ikon: 'etkilesim', ad: 'İlaç etkileşimi', alt: 'İlaçlarınız birbirini etkiliyor mu?', e: 'git', x: 'etkilesim' }, 'etkilesim'),
                R({ ikon: 'belge', ad: 'Doktor raporu', alt: 'Doktorunuza ya da eczacınıza verin', e: 'git', x: 'rapor' }, 'pdf eczaci rapor'),
            ] },
            { baslik: 'Veri ve gizlilik', satirlar: [
                A({ ikon: 'flas', ad: 'Yapay zekâ özellikleri', alt: a.yz ? (a.yzTarih ? `${gecBicim(a.yzTarih)} tarihinde izin verdiniz` : 'Açık: kutu fotoğrafı ve ilaç listesi yapay zekâya gidebilir') : 'Kapalı: fotoğraf ve ilaç listesi yapay zekâya gitmez', acik: a.yz, e: 'ay-yz' }, 'ai yz izin riza fotograf barkod'),
                misafir
                    ? R({ ikon: 'bulutkapali', ad: 'Bulut eşitlemesi', alt: 'Giriş yapınca açılabilir', e: 'git', x: 'giris' }, 'yedek bulut esitleme')
                    : A({ ikon: a.bulut ? 'bulut' : 'bulutkapali', ad: 'Bulut eşitlemesi', alt: a.bulut ? 'Açık: ilaç ve doz bilgileri hesabınıza kopyalanır' : 'Kapalı: ilaç ve doz bilgileri yalnız bu telefonda', acik: a.bulut, e: 'ay-bulut' }, 'yedek bulut esitleme'),
                ...(!misafir && !a.bulut && a.bulutKopya !== false ? [R({ ikon: 'cop', ad: 'Buluttaki kopyayı sil', alt: 'Eşitleme açıkken kopyalanmış eski ilaç ve doz kayıtları', e: 'ay-kopya-sil', tehlike: true, ok: false }, 'bulut sil')] : []),
                R({ ikon: 'indir', ad: 'Yedekle ve aktar', alt: 'Verilerinizin yedek dosyasını oluşturur', e: 'ay-yedek' }, 'backup disa aktar'),
                R({ ikon: 'yukle', ad: 'Yedekten geri yükle', alt: 'Kaydettiğiniz yedeği geri yükler', e: 'ay-geri-yukle' }, 'restore'),
                R({ ikon: 'kalkan', ad: 'Gizlilik politikası', alt: 'Verilerinizin nasıl kullanıldığı', e: 'demo-dis', x: 'tarayıcıda gizlilik politikası sayfası' }, 'kvkk'),
            ] },
            { baslik: 'Hesap', satirlar: [
                R({ on: P.avatar(misafir ? '?' : adGoster, 48), ad: adGoster, alt: `${misafir ? 'Giriş yapılmadı, veriler yalnız bu telefonda' : `${K.s.premium ? 'Premium plan' : 'Ücretsiz plan'}, ${a.bulut ? 'bulut eşitlemesi açık' : 'veriler yalnız bu telefonda'}`}`, e: 'git', x: 'hesap' }, `hesap profil ${u.eposta || ''} giris`),
                R({ ikon: 'yildiz', ad: K.s.premium ? 'Planı gör' : "Premium’a geç", alt: K.s.premium ? 'Premium planınız etkin' : 'Sınırsız yapay zekâ ve ek özellikler', e: 'git', x: 'premium' }, 'abonelik plan'),
                R({ ikon: 'kilit', ad: 'PIN ve güvenlik', alt: a.pin ? `PIN açık${a.biyo ? ', parmak izi açık' : ''}` : 'Kapalı: telefonu kullanan ilaçlarınızı görebilir', e: 'git', x: 'guvenlik' }, 'sifre parmak izi kilit'),
            ] },
            { baslik: 'Yardım', satirlar: [
                R({ ikon: 'soru', ad: 'Sıkça sorulan sorular', alt: 'Alarm çalmazsa, verileriniz, kaçan doz', e: 'ay-sss' }, 'sss yardim'),
                R({ ikon: 'bilgi', ad: 'Hakkında', alt: `Sürüm ${SURUM}`, e: 'ay-hakkinda' }, 'surum versiyon iletisim'),
            ] },
            { baslik: 'Oturum', gizliBaslik: true, satirlar: [
                R({ ikon: 'cikis', ad: misafir ? 'Giriş yap ya da hesap aç' : 'Oturumu kapat', alt: misafir ? 'Yakınlarınız sizi izleyebilsin, verileriniz yedeklensin' : '', e: 'ay-cikis', tehlike: !misafir, ok: misafir }, 'cikis oturum giris hesap ac'),
                ...(misafir ? [] : [R({ ikon: 'cop', ad: 'Hesabımı ve verilerimi sil', alt: 'Kalıcıdır, geri alınamaz', e: 'ay-hesap-sil', tehlike: true, ok: false }, 'hesap sil')]),
            ] },
        ];
    }

    function durumBlogu() {
        const a = K.s.ayar, iz = K.s.izin;
        const eksik = IZIN.filter(i => !iz[i.id]);
        const bild = !iz.bildirim, gec = !iz.alarm || !iz.pil, tamKapali = !iz.tamEkran || !a.tamEkran;
        const tur = bild ? 'hata' : eksik.length || tamKapali ? 'uyari' : 'tamam';
        const yanit = bild ? 'Hayır, çalmayacak' : gec ? 'Çalacak, ama gecikebilir' : tamKapali ? 'Çalacak, ama tam ekran açılmayacak' : 'Evet, çalacak';
        const s = K.siradaki(), y = !s && K.yarinIlk();
        let sira = '', siraAlt = '';
        if (s) {
            sira = `Sıradaki alarm ${s.saat}`;
            siraAlt = `${s.dozlar.map(d => d.ilac.ad).join(', ')}, ${K.goreli(s.dk)}`;
            if (a.gece && geceIci(s.dk)) siraAlt += '. Gece Modu: tam ekran açılmaz, bildirim yinelenir.';
        } else if (y) { sira = 'Bugün bekleyen doz yok'; siraAlt = `Sıradaki alarm yarın ${y.saat}, ${y.dozlar.map(d => d.ilac.ad).join(', ')}`; }
        else { sira = 'Planlı doz yok'; siraAlt = 'Önce bir ilaç ekleyin.'; }
        const ikon = tur === 'tamam' ? P.ikon('tik', 30) : P.ikon('uyari', 30);
        return `<section class="ay-durum ${tur}" aria-label="Alarm durumu">
            <div class="ay-d-ust"><span class="ay-d-ikon">${ikon}</span><div><div class="ay-d-soru">Alarmım çalacak mı?</div><div class="ay-d-yanit" role="status">${yanit}</div></div></div>
            <div class="ay-d-satir">${P.ikon('zil', 22)}<span class="orta"><b>${kac(sira)}</b><span class="ikincil-yazi" style="display:block">${kac(siraAlt)}</span></span></div>
            ${eksik.map(i => `<div class="ay-d-satir eksik ${i.id === 'bildirim' ? 'hata' : ''}">${P.ikon('uyari', 22)}<span class="orta">${kac(i.kisa)}</span><button class="dugme ikincil kucuk" data-e="ay-izin-iste" data-x="${i.id}">Düzelt</button></div>`).join('')}
            ${!a.tamEkran && iz.tamEkran ? `<div class="ay-d-satir">${P.ikon('bilgi', 22)}<span class="orta">Tam ekran alarm ayarı kapalı. Alarm yalnız bildirim olarak gelir.</span><button class="dugme ikincil kucuk" data-e="ay-tamekran">Aç</button></div>` : ''}
            ${P.dugme('Test alarmını çal', { tur: 'ikincil', e: 'git', x: 'izinler', ikon: 'zil', sinif: 'tam' })}
        </section><div class="bosluk" style="height:4px"></div>`;
    }

    K.ekran('ayarlar', {
        sekme: 'ayarlar', canli: true,
        ciz() {
            const ara = norm(D.ara).trim();
            const G = gruplar();
            const bolum = g => `${g.baslik && !(g.gizliBaslik && !ara) ? P.bolum(g.baslik, '', ara ? '' : g.aciklama || '') : g.aciklama && !ara ? P.bolum('', '', g.aciklama) : '<div style="height:16px"></div>'}${P.grup(g.satirlar.map(r => r.html))}`;
            let govde;
            if (ara) {
                const kel = ara.split(/\s+/);
                const sonuc = G.map(g => ({ ...g, satirlar: g.satirlar.filter(r => kel.every(k => r.t.includes(k))) })).filter(g => g.satirlar.length);
                const n = sonuc.reduce((t, g) => t + g.satirlar.length, 0);
                govde = sonuc.length ? `<p class="aciklama" role="status" style="margin-top:0">${n} ayar bulundu.</p>${sonuc.map(bolum).join('')}` : P.bos('Bu aramayla ayar yok', 'Başka bir kelime deneyin: melodi, tema, PIN, yedek gibi.', P.dugme('Aramayı temizle', { tur: 'ikincil', e: 'ay-ara-temizle' }));
            } else govde = `${durumBlogu()}${G.map(bolum).join('')}`;
            return `${P.ust('Ayarlar', { geri: false })}
            <div class="arama" role="search">${P.ikon('arama', 20)}<input id="ay-ara" class="girdi" type="text" inputmode="search" autocomplete="off" placeholder="Ayarlarda ara" aria-label="Ayarlarda ara" data-g="ay-ara" value="${kac(D.ara)}">${D.ara ? `<button class="ay-ara-temizle" data-e="ay-ara-temizle" aria-label="Aramayı temizle">${P.ikon('kapat', 20)}</button>` : ''}</div>
            ${govde}<div style="height:12px"></div>`;
        },
        kapandi() { D.ara = ''; },
    });

    /* ---------- Ayarlar eylemleri ---------- */
    const guncel = () => { K.yenile(); if (K._sheet) K.sheetCiz(); };
    K.eylem({
        'ay-ara': v => { D.ara = v; K.ciz(); },
        'ay-ara-temizle': () => { D.ara = ''; K.ciz(); const e = document.getElementById('ay-ara'); if (e) e.focus(); },

        /* melodi ve ses */
        'ay-melodi-ac': () => sheetAc({
            baslik: 'Alarm melodisi',
            icerik: () => `<p>Dokununca seçilir ve çalar.</p>${K.sessiz ? `<div style="margin:0 0 12px">${P.serit('sessiz', 'Demo sesi kapalı. Kumandadan açabilirsiniz.', { tur: 'bilgi' })}</div>` : ''}${P.secenekler(K.MELODILER.map(m => [m[0], m[1], m[2]]), K.s.ayar.melodi, 'ay-melodi')}`,
            alt: P.dugme('Tamam', { e: 'sheet-kapat' }),
        }),
        'ay-melodi': id => { K.s.ayar.melodi = id; K.melodiCal(id, K.s.ayar.ses); guncel(); },
        'ay-ses-ac': () => sheetAc({
            baslik: 'Ses seviyesi',
            icerik: () => `<p>Dokununca seçilir ve bu seviyede çalar. Hayati işaretli ilaçlarda alarm sesi en az %80’e çıkar.</p>${P.secenekler([['30', '%30 düşük', 'Gece ve sessiz ortamlar için'], ['50', '%50 orta'], ['70', '%70 yüksek'], ['80', '%80 standart', 'Önerilen'], ['85', '%85 güçlü'], ['100', '%100 en yüksek', 'Hayati alarmlar ve derin uyku için']], String(K.s.ayar.ses), 'ay-ses')}`,
            alt: P.dugme('Tamam', { e: 'sheet-kapat' }),
        }),
        'ay-ses': v => { K.s.ayar.ses = +v; K.melodiCal(K.s.ayar.melodi, +v); guncel(); },

        /* tam ekran alarm: kapatırken onay */
        'ay-tamekran': async () => {
            const a = K.s.ayar;
            if (!a.tamEkran) { a.tamEkran = true; K.yenile(); K.snack('Alarm ilaç vaktinde kilit ekranını uyandıracak.'); return; }
            const ok = await K.onay({ baslik: 'Tam ekran alarmı kapat?', metin: 'İlaç alarmlarınız artık kilit ekranını uyandırmayacak ve tam ekran açılmayacak. Alarm yalnız bildirim olarak gelir; telefon sessizdeyse alarmı duymayabilir ve dozu kaçırabilirsiniz.', evet: 'Yine de kapat', hayir: 'Vazgeç', vurguHayir: true });
            if (ok) { a.tamEkran = false; K.yenile(); K.snack('Tam ekran alarm kapatıldı. Yalnız bildirim gelecek.'); }
        },
        'ay-adgizle': () => { const a = K.s.ayar; a.adGizle = !a.adGizle; K.yenile(); K.snack(a.adGizle ? 'Bildirimde ve kilit ekranında ilaç adı yazmayacak.' : 'Bildirimde ilaç adı ve doz görünecek.'); },

        /* erteleme */
        'ay-erte-ac': () => sheetAc({
            baslik: 'Erteleme',
            icerik: () => `<p>Alarmı yanıtlamazsanız kaç dakika sonra yeniden çalsın? Dokunduğunuzda anında kaydedilir.</p><div class="ic"><div class="ay-etiket-k">Erteleme süresi</div>${P.cipler([[5, '5 dakika'], [10, '10 dakika'], [15, '15 dakika'], [20, '20 dakika']], K.s.ayar.erteleDk, 'ay-erte-dk', { ad: 'Erteleme süresi' })}<div class="ay-etiket-k" style="margin-top:20px">En çok kaç kez ertelenebilir?</div>${P.cipler([[1, '1 kez'], [2, '2 kez'], [3, '3 kez'], [5, '5 kez']], K.s.ayar.erteleMax, 'ay-erte-max', { ad: 'Erteleme hakkı' })}<p class="ikincil-yazi" style="padding:16px 0 4px">Hak bitince alarmda yalnız “Aldım” ve “Atla” kalır.</p></div>`,
            alt: P.dugme('Tamam', { e: 'sheet-kapat' }),
        }),
        'ay-erte-dk': v => { K.s.ayar.erteleDk = +v; guncel(); },
        'ay-erte-max': v => { K.s.ayar.erteleMax = +v; guncel(); },

        /* günlük düzen */
        'ay-saat': async x => {
            const ad = { uyanma: 'Uyanma saati', uyku: 'Uyku saati', geceBas: 'Gece Modu başlangıcı', geceBit: 'Gece Modu bitişi' }[x];
            const a = K.s.ayar, s = await K.saatSor(ad, a[x]);
            if (!s) return;
            if (x === 'uyanma' || x === 'uyku') {
                const sorun = K.gunDuzeniSorunu(x === 'uyanma' ? s : a.uyanma, x === 'uyku' ? s : a.uyku);
                if (sorun) { K.bilgi('Saat değişmedi', `${sorun} Önceki saat korundu.`); return; }
                a[x] = s; a.vakitler = K.vakitHesapla(a.uyanma, a.uyku); K.yenile(); K.snack(`${ad}: ${s}. Yeni ilaç eklerken önerilen saatler buna göre değişir.`);
                return;
            }
            a[x] = s; K.yenile(); K.snack(`${ad}: ${s}`);
        },
        'ay-gece': () => { const a = K.s.ayar; a.gece = !a.gece; K.yenile(); K.snack(a.gece ? `Gece Modu ${a.geceBas} ile ${a.geceBit} arası açık.` : 'Gece Modu kapandı.'); },

        /* görünüm */
        'ay-kolay': () => { const a = K.s.ayar; a.kolay = !a.kolay; K.temaUygula(); K.yenile(); },
        'ay-tema-ac': () => sheetAc({
            baslik: 'Tema',
            icerik: () => P.secenekler([['acik', 'Açık'], ['koyu', 'Koyu'], ['sistem', 'Telefonun ayarına uy', 'Telefonunuz koyu moddaysa uygulama da koyu olur']], K.s.ayar.tema, 'ay-tema'),
        }),
        'ay-tema': x => { K.s.ayar.tema = x; K.sheetKapat(true); K.temaUygula(); K.yenile(); },
        'ay-palet': x => { K.s.ayar.palet = x; K.temaUygula(); K.yenile(); },
        'ay-yazi': x => { K.s.ayar.yaziOlcek = +x; K.temaUygula(); K.yenile(); },
        'ay-dil-ac': () => sheetAc({ baslik: 'Uygulama dili', icerik: () => P.secenekler([['tr', 'Türkçe'], ['en', 'English', 'Bu demoda yalnız Türkçe var']], 'tr', 'ay-dil') }),
        'ay-dil': x => { if (x === 'en') { K.sheetKapat(true); K.snack('Bu demo yalnız Türkçe. Gerçek uygulamada bütün ekranlar İngilizce olur.'); } else K.sheetKapat(); },

        /* veri ve gizlilik */
        'ay-yz': async () => {
            const a = K.s.ayar;
            if (a.yz) { a.yz = false; K.yenile(); K.snack('Yapay zekâ kapatıldı. Fotoğraf ve ilaç listesi artık gitmez.'); return; }
            const ok = await rizaSor('yz');
            if (ok) { a.yz = true; a.yzTarih = K.bugun(); K.yenile(); K.snack('İzin verildi. Yapay zekâ özellikleri açık.'); } else K.snack('İzin verilmedi. Yapay zekâ özellikleri kapalı kalır.');
        },
        'ay-bulut': async () => {
            const a = K.s.ayar;
            if (K.s.kullanici.misafir) { K.bilgi('Giriş gerekli', 'Bulut eşitlemesi için hesabınızla giriş yapın.'); return; }
            if (!a.bulut) {
                const ok = await rizaSor('bulut');
                if (ok) { a.bulut = true; a.bulutKopya = true; a.sonEsitleme = K.simdi().toISOString(); K.yenile(); K.snack('Bulut eşitlemesi açık. Verileriniz hesabınıza kopyalandı.'); } else K.snack('İzin verilmedi. Veriler yalnız bu telefonda kalır.');
                return;
            }
            const ok = await K.onay({ baslik: 'Bulut eşitlemesi kapatılsın mı?', metin: 'Yeni ilaç ve doz bilgileriniz buluta gitmez; yakınlarınız bunları göremez ve bildirim almaz. Alarmlarınız çalışmaya devam eder. Buluttaki eski kopyanın silinip silinmeyeceği ardından sorulur.', evet: 'Kapat', hayir: 'Vazgeç', yikici: true, vurguHayir: true });
            if (!ok) return;
            a.bulut = false; K.yenile();
            await bulutKopyaSor();
        },
        'ay-kopya-sil': () => bulutKopyaSor(),
        'ay-yedek': () => yedekSheet(),
        'ay-yedek-kopya': () => {
            const m = yedekMetni();
            const yedek = () => { K.sheetKapat(true); K.snack('Panoya yazılamadı. “Dosya olarak kaydet”i deneyin.'); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m).then(() => { K.sheetKapat(true); K.snack('Yedek panoya kopyalandı. İstediğiniz yere yapıştırıp saklayın.'); }, yedek); else yedek();
        },
        'ay-yedek-dosya': () => { indir(yedekMetni()); K.sheetKapat(true); K.snack('Yedek dosyası kaydediliyor.'); },
        'ay-geri-yukle': () => { D.yedekMetin = ''; D.yedekHata = ''; geriYukleSheet(); },
        'ay-yedek-g': v => { D.yedekMetin = v; D.yedekHata = ''; const b = document.querySelector('[data-e="ay-yedek-yukle"]'); if (b) b.disabled = !v.trim(); },
        'ay-yedek-yapistir': () => {
            if (!(navigator.clipboard && navigator.clipboard.readText)) { K.snack('Pano okunamıyor. Metni kutuya yapıştırın.'); return; }
            navigator.clipboard.readText().then(t => { D.yedekMetin = t; D.yedekHata = ''; K.sheetCiz(); }, () => K.snack('Pano okunamadı. Metni kutuya yapıştırın.'));
        },
        'ay-yedek-yukle': async () => {
            let v = null;
            try { v = JSON.parse(D.yedekMetin); } catch (e) { v = null; }
            if (!v || !Array.isArray(v.ilaclar) || !v.kayit || typeof v.kayit !== 'object') { D.yedekHata = 'Bu metin geçerli bir yedek değil. Yedekle ve aktar ile aldığınız metni yapıştırın.'; K.sheetCiz(); return; }
            const ok = await K.onay({ baslik: 'Yedek geri yüklensin mi?', metin: `İlaçlar: ${v.ilaclar.length}\nDoz geçmişi: ${Object.keys(v.kayit).length} kayıt\nMevcut verileriniz bu yedekle değiştirilecek. Onaylıyor musunuz?`, evet: 'Geri yükle', hayir: 'Vazgeç', yikici: true, vurguHayir: true });
            if (!ok) { geriYukleSheet(); return; }
            const s = K.s;
            s.ilaclar = v.ilaclar; s.kayit = v.kayit; s.ertele = v.ertele || {};
            if (v.kimlik) s.kimlik = v.kimlik;
            s.bakicilar = v.bakicilar || []; s.receteler = v.receteler || []; s.vital = v.vital || [];
            if (v.ayar) s.ayar = { ...s.ayar, ...v.ayar, pin: s.ayar.pin };
            K.sonCalma = K.simdiDk(); K.temaUygula(); K.yenile(); K.snack('Yedek geri yüklendi.');
        },

        /* yardım */
        'ay-sss': () => sssSheet(),
        'ay-hakkinda': () => hakkindaSheet(),

        /* oturum */
        'ay-cikis': () => cikisYap(),
        'ay-hesap-sil': () => silSheet(),
        'ay-sil-yaz': v => { D.silYaz = v; D.silHata = ''; const b = document.querySelector('[data-e="ay-sil-onay"]'); if (b) b.disabled = !silGecerli() || D.siliyor; },
        'ay-sil-onay': () => {
            if (!silGecerli() || D.siliyor) return;
            if (K.s.cevrimdisi) { D.silHata = 'Hesabınız silinemedi. Verilerinize hâlâ erişebiliyorsunuz. İnternet bağlantınızı kontrol edip tekrar deneyin.'; K.sheetCiz(); return; }
            D.siliyor = true; D.silHata = ''; K.sheetCiz();
            setTimeout(() => {
                if (!D.siliyor) return;
                D.siliyor = false;
                if (K.s.cevrimdisi) { D.silHata = 'Hesabınız silinemedi. Verilerinize hâlâ erişebiliyorsunuz. İnternet bağlantınızı kontrol edip tekrar deneyin.'; K.sheetCiz(); return; }
                K.sheetKapat(true);
                if (K.basla) K.basla('ilk'); else K.sifirla('ilk');
                K.snack('Hesabınız ve verileriniz silindi.');
            }, 1600);
        },

        /* izinler */
        'ay-izin-iste': id => izinIste(id),
        'ay-izin-ver': id => { const t = IZIN.find(i => i.id === id); K.s.izin[id] = true; K.sheetKapat(true); K.yenile(); K.snack(t.ver); },
        'ay-izin-verme': id => { const t = IZIN.find(i => i.id === id); K.sheetKapat(true); K.snack(t.verme); },
        'ay-uretici-ac': () => ureticiSheet(),
        'ay-uretici': x => { D.uretici = x; K.sheetCiz(); },
        'ay-sn': x => { D.sn = +x; K.ciz(); },
        'ay-test-kilit': () => { D.kilitle = !D.kilitle; K.ciz(); },
        'ay-test-baslat': () => denemeBaslat(),
        'ay-test-iptal': () => { clearInterval(denemeZ); D.deneme = null; K.ciz(); K.snack('Test iptal edildi.'); },
    });

    /* ============================================================
       İZİNLER
       ============================================================ */
    K.ekran('izinler', {
        ciz() {
            const iz = K.s.izin, n = izinSay(), r = D.sonDeneme;
            const durum = n < 4 ? P.serit('uyari', `${4 - n} izin eksik. Eksik izin varken alarm çalmayabilir ya da gecikebilir.`, { tur: iz.bildirim ? '' : 'tehlike' })
                : !K.s.ayar.tamEkran ? P.serit('bilgi', 'Tam ekran alarm ayarı kapalı. Alarm yalnız bildirim olarak gelir.', { tur: 'bilgi', e: 'ay-tamekran', dugme: 'Aç' }) : '';
            const kart = t => { const v = !!iz[t.id]; return `<div class="ay-izin">${P.goz(v ? 'alindi' : 'gecikti', 32)}<div class="orta"><div class="ad">${kac(t.ad)}${v ? '' : P.durumEtiketi('gecikti', 'İzin verilmedi')}</div><p>${kac(t.neden)}</p>${v ? '' : `<div style="margin-top:12px">${P.dugme('İzin ver', { tur: 'ikincil', kucuk: 1, sinif: 'kucuk', e: 'ay-izin-iste', x: t.id })}</div>`}</div></div>`; };
            const test = D.deneme
                ? `<div class="ay-sayac-kart" role="timer" aria-live="off"><div class="ikincil-yazi" style="font-weight:600">Test alarmı çalacak</div><div><span class="ay-sayac sayi">${Math.ceil(kalanSn())}</span> <span class="ikincil-yazi" style="font-size:var(--y19)">saniye</span></div><div class="ay-iz"><i style="width:${Math.max(0, 100 - (kalanSn() / D.deneme.sn) * 100)}%"></i></div><p class="ikincil-yazi">${D.deneme.kilit ? 'Ekran kilitli. Alarm kilit ekranında açılacak.' : 'Şimdi güç tuşuyla ekranı kilitleyin ya da bu ekranda bekleyin.'}</p>${P.dugme('İptal', { tur: 'ikincil', e: 'ay-test-iptal' })}</div>`
                : `<div class="ic">${P.cipler([[5, '5 saniye'], [10, '10 saniye'], [30, '30 saniye']], D.sn, 'ay-sn', { ad: 'Kaç saniye sonra çalsın?' })}</div><div style="height:12px"></div>${P.grup(P.anahtar({ ikon: 'kilit', ad: 'Ekranı da kilitle', alt: 'Telefon kilitlenir, alarm kilit ekranında çalar', acik: D.kilitle, e: 'ay-test-kilit' }))}<div class="ic" style="padding-top:14px">${P.dugme(`${D.sn} saniye sonra test alarmını çal`, { e: 'ay-test-baslat', ikon: 'zil', sinif: 'tam buyuk' })}</div>`;
            const son = r && !D.deneme ? `<div style="margin-top:14px">${P.serit(r.sonuc === 'tam' ? 'tik' : 'uyari', r.sonuc === 'tam' ? `Son deneme ${r.saat}: alarm tam ekran açıldı.` : r.sonuc === 'bildirim' ? `Son deneme ${r.saat}: yalnız bildirim geldi. Tam ekran için izin ve ayar açık olmalı.` : `Son deneme ${r.saat}: bildirim izni kapalı olduğu için alarm çalmadı.`, { tur: r.sonuc === 'tam' ? 'basari' : r.sonuc === 'yok' ? 'tehlike' : '' })}</div>` : '';
            return `${P.ust('İzinler ve test alarmı', { alt: 'Alarmın çalması için dört şey gerekir' })}
            ${durum}${P.bolum('Sistem izinleri', `${n} / 4 tamam`)}
            <div class="grup">${IZIN.map(kart).join('')}</div>
            ${P.bolum('Telefonunuza özel adımlar', '', 'Bazı telefonlar uygulamayı arka planda uyutur. Alarm bu yüzden çalmayabilir.')}
            ${P.grup(P.satir({ ikon: 'pil', ad: 'Pil ve arka plan rehberi', alt: 'Samsung, Xiaomi, Huawei, Oppo ve diğerleri', e: 'ay-uretici-ac' }))}
            ${P.bolum('Test alarmı', '', 'Gerçek alarm gibi çalar. Alarmın ekranı uyandırdığını görmek için ekranı da kilitleyin.')}
            ${test}${son}
            <div class="ic" style="padding-top:24px"><p class="ikincil-yazi">Bu izinler yalnız ilaç hatırlatmaları için kullanılır.</p></div>`;
        },
    });

    /* ============================================================
       SESLENDİRME
       ============================================================ */
    let okuyor = false, okuZ = null;
    const okuDestek = () => 'speechSynthesis' in window;
    const ornekIlac = () => { const s = K.siradaki(); return s ? s.dozlar[0].ilac : K.s.ilaclar.find(i => i.aktif) || K.s.ilaclar[0] || null; };
    const cumle = () => K.okumaMetni([ornekIlac() || { ad: 'Örnek ilaç', guc: '', adet: 1, form: 'tablet', talimat: 'any_time' }]);
    const okunacak = () => Array(K.s.ayar.tts.tekrar || 1).fill(cumle()).join(' ');
    const okuDur = () => { K.sus(); okuyor = false; clearInterval(okuZ); };
    function oku() {
        if (!K.oku(okunacak())) { K.snack('Bu tarayıcı sesli okumayı desteklemiyor.'); return; }
        okuyor = true; clearInterval(okuZ);
        const bas = Date.now();
        okuZ = setInterval(() => {
            const bitti = Date.now() - bas > 1200 && !speechSynthesis.speaking && !speechSynthesis.pending;
            if (!bitti && Date.now() - bas < 60000) return;
            clearInterval(okuZ); okuyor = false;
            if (aktifEkran() === 'seslendirme') K.ciz();
        }, 400);
        K.ciz();
    }
    const yakin = (v, l) => l.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b));

    K.ekran('seslendirme', {
        ciz() {
            const a = K.s.ayar, t = a.tts, i = ornekIlac();
            const bas = P.ust('Sesli okuma', { alt: 'Alarmda ilaç bilgisini okur' });
            const ana = P.grup(P.anahtar({ ikon: 'mikrofon', ad: 'Alarmda sesli okuma', alt: t.acik ? 'Açık, alarmlarda ilaç bilgisi okunur' : 'Kapalı, yalnız standart alarm çalar', acik: t.acik, e: 'ay-tts-ana' }));
            if (!t.acik) return `${bas}${ana}<div style="height:12px"></div>${P.serit('bilgi', 'Kapalıyken alarm yalnız melodi ve titreşimle çalar. Açınca ne okunacağını buradan seçersiniz.', { tur: 'bilgi' })}`;
            const dil = [['ad', 'İlaç adı', i ? i.ad : 'Aspirin'], ['doz', 'Doz bilgisi', i ? K.dozYaz(i) : '500 mg, 1 tablet'], ['talimat', 'Kullanım talimatı', i && i.talimat !== 'any_time' ? K.TALIMAT[i.talimat] : K.TALIMAT.after_meal]];
            return `${bas}${ana}
            ${P.bolum('Örnek duyuru')}
            ${okuDestek() ? '' : `<div style="margin-bottom:12px">${P.serit('uyari', 'Bu tarayıcı sesli okumayı desteklemiyor. Gerçek telefonda duyarsınız.', { tur: '' })}</div>`}
            <div class="ay-cumle" aria-live="polite">“${kac(cumle())}”<small>Alarmda böyle okunur${t.tekrar > 1 ? `, ${t.tekrar} kez tekrarlanır` : ''}.${a.adGizle ? ' İlaç adını gizle açık olduğu için ad ve doz okunmaz.' : ''}</small></div>
            <div class="ic">${P.dugme(okuyor ? 'Okumayı durdur' : 'Dinle', { tur: okuyor ? 'ikincil' : 'ana', e: 'ay-dinle', ikon: okuyor ? 'duraklat' : 'ses', sinif: 'tam buyuk' })}</div>
            ${P.bolum('Neleri okusun?')}
            ${P.grup(dil.map(([k, ad, ornek]) => P.anahtar({ ad, alt: `Örn. ${ornek}`, acik: !!t[k], e: 'ay-tts-oge', x: k })))}
            ${P.bolum('Konuşma hızı', '', 'Okuma temposu.')}
            <div class="ic">${P.cipler([[0.85, 'Sakin'], [1, 'Normal'], [1.15, 'Akıcı']], yakin(t.hiz, [0.85, 1, 1.15]), 'ay-tts-hiz', { ad: 'Konuşma hızı' })}</div>
            ${P.bolum('Ses tonu')}
            <div class="ic">${P.cipler([[0.85, 'Kalın'], [1, 'Normal'], [1.15, 'İnce']], yakin(t.ton, [0.85, 1, 1.15]), 'ay-tts-ton', { ad: 'Ses tonu' })}</div>
            ${P.bolum('Tekrar sayısı', '', 'Duyuru kaç kez okunsun?')}
            <div class="ic">${P.cipler([[1, '1 kez'], [2, '2 kez'], [3, '3 kez']], t.tekrar, 'ay-tts-tekrar', { ad: 'Tekrar sayısı' })}</div>`;
        },
        kapandi() { okuDur(); },
    });
    K.eylem({
        'ay-tts-ana': () => { const t = K.s.ayar.tts; t.acik = !t.acik; if (!t.acik) okuDur(); K.yenile(); },
        'ay-tts-oge': k => { const t = K.s.ayar.tts; t[k] = !t[k]; K.yenile(); },
        'ay-tts-hiz': v => { K.s.ayar.tts.hiz = +v; K.kaydet(); oku(); },
        'ay-tts-ton': v => { K.s.ayar.tts.ton = +v; K.kaydet(); oku(); },
        'ay-tts-tekrar': v => { K.s.ayar.tts.tekrar = +v; K.yenile(); },
        'ay-dinle': () => { if (okuyor) { okuDur(); K.ciz(); } else oku(); },
    });

    /* ============================================================
       GÜVENLİK
       ============================================================ */
    const G = { mod: null, adim: '', giris: '', yeni: '', hata: '', bekle: false };
    const ADIMLAR = { koy: ['yeni', 'tekrar'], degistir: ['eski', 'yeni', 'tekrar'], kaldir: ['eski'] };
    const PIN_METIN = {
        eski: ['Şimdiki PIN’inizi girin', 'Devam etmek için önce şimdiki PIN gerekir.'],
        yeni: ['6 haneli PIN belirleyin', 'Telefonunuzu başkası açarsa ilaçlarınızı görmesin.'],
        tekrar: ['PIN’i tekrar girin', 'Aynı altı haneyi bir kez daha girin.'],
    };
    function zayifPin(p) {
        const d = p.split('').map(Number);
        if (/(\d)\1\1/.test(p) || /^(\d{1,3})\1+$/.test(p)) return 'Aynı rakamlar ya da aynı grup tekrar ediyor (örn. 111111, 121212). Tahmin etmesi çok kolay, başka bir PIN seçin.';
        for (let i = 0; i < 4; i++) { const a = d[i + 1] - d[i], b = d[i + 2] - d[i + 1]; if (Math.abs(a) === 1 && a === b) return 'Ardışık rakamlar içeriyor (örn. 123 ya da 987). Tahmin etmesi çok kolay, başka bir PIN seçin.'; }
        const yil = x => x >= 1900 && x <= 2035;
        if (yil(+p.slice(0, 4)) || yil(+p.slice(2))) return 'Yıl gibi görünüyor (örn. 1985 ya da 2026). Doğum yılı en çok denenen PIN’lerdendir, başka bir PIN seçin.';
        return null;
    }
    function pinIsle() {
        G.bekle = false;
        if (!G.mod) return;
        const g = G.giris, a = K.s.ayar; G.giris = '';
        if (G.adim === 'eski') {
            if (g !== a.pin) { G.hata = 'PIN yanlış. Yeniden deneyin.'; K.titret(120); K.ciz(); return; }
            if (G.mod === 'kaldir') { pinKaldirSor(); return; }
            G.adim = 'yeni';
        } else if (G.adim === 'yeni') {
            const z = zayifPin(g);
            if (z) { G.hata = z; K.titret(120); K.ciz(); return; }
            if (G.mod === 'degistir' && g === a.pin) { G.hata = 'Yeni PIN şimdikiyle aynı. Farklı bir PIN seçin.'; K.ciz(); return; }
            G.yeni = g; G.adim = 'tekrar';
        } else {
            if (g !== G.yeni) { G.hata = 'İki PIN aynı olmadı. Yeni PIN’i baştan girin.'; G.yeni = ''; G.adim = 'yeni'; K.titret(120); K.ciz(); return; }
            const ilk = G.mod === 'koy'; a.pin = g; G.mod = null; G.yeni = '';
            K.yenile(); K.snack(ilk ? 'PIN belirlendi. Uygulama kilidi açık.' : 'PIN değiştirildi.'); return;
        }
        K.ciz();
    }
    async function pinKaldirSor() {
        const a = K.s.ayar;
        const ok = await K.onay({ baslik: 'PIN koruması kaldırılsın mı?', metin: `Uygulama kilidi kapanır; telefonunuzu kullanan biri ilaç bilgilerinizi görebilir.${a.biyo ? ' Parmak iziyle açma da kapanır.' : ''}`, evet: 'PIN’i kaldır', hayir: 'Vazgeç', yikici: true, vurguHayir: true });
        G.mod = null; G.giris = '';
        if (ok) { a.pin = null; a.biyo = false; K.yenile(); K.snack('PIN kaldırıldı. Uygulama kilidi kapalı.'); } else K.ciz();
    }
    const pinBaslat = mod => { G.mod = mod; G.adim = ADIMLAR[mod][0]; G.giris = ''; G.yeni = ''; G.hata = ''; G.bekle = false; K.ciz(); };

    function pinGorunum() {
        const ad = ADIMLAR[G.mod], n = ad.indexOf(G.adim) + 1, [b, alt] = PIN_METIN[G.adim];
        const baslik = G.mod === 'koy' ? 'PIN belirle' : G.mod === 'degistir' ? 'PIN’i değiştir' : 'PIN’i kaldır';
        return `${P.ust(baslik)}
        <div class="ic" style="text-align:center;padding-top:10px"><h2 style="font-size:var(--y22)">${b}</h2><p class="ikincil-yazi" style="margin-top:6px">${G.mod === 'kaldir' ? 'PIN’i kaldırmak için önce onu girin.' : alt}</p></div>
        ${K.pinGozler(G.giris.length)}
        <div class="ay-pin-bilgi" role="status" aria-live="polite">${G.hata ? `${P.ikon('uyari', 22)}<span>${kac(G.hata)}</span>` : ''}</div>
        ${K.tusTakimi('ay-pin', false)}
        <p class="ikincil-yazi" style="text-align:center;margin-top:16px;padding:0 24px">${ad.length > 1 ? `Adım ${n} / ${ad.length}. ` : ''}PIN bu telefonda saklanır.</p>`;
    }

    K.ekran('guvenlik', {
        ciz() {
            if (G.mod) return pinGorunum();
            const a = K.s.ayar, pin = !!a.pin;
            return `${P.ust('Güvenlik ve PIN', { alt: 'Uygulama kilidi ve parmak izi' })}
            <section class="ay-durum ${pin ? 'tamam' : 'notr'}"><div class="ay-d-ust"><span class="ay-d-ikon">${P.ikon('kilit', 28)}</span><div><div class="ay-d-yanit" role="status">Uygulama kilidi ${pin ? 'açık' : 'kapalı'}</div><div class="ikincil-yazi" style="margin-top:2px">${pin ? 'Uygulamayı açarken PIN' + (a.biyo ? ' ya da parmak izi' : '') + ' istenir.' : 'Telefonu kullanan biri ilaç bilgilerinizi görebilir.'}</div></div></div></section>
            ${P.bolum('PIN')}
            ${pin ? P.grup([P.satir({ ikon: 'kilit', ad: 'PIN’i değiştir', alt: 'Şimdiki PIN’inizi girerek yenisini belirleyin', e: 'ay-pin-baslat', x: 'degistir' }), P.satir({ ikon: 'cop', ad: 'PIN’i kaldır', alt: 'Uygulama kilidi kapanır', e: 'ay-pin-baslat', x: 'kaldir', tehlike: true, ok: false })]) : `<div class="ic">${P.dugme('PIN belirle', { e: 'ay-pin-baslat', x: 'koy', ikon: 'kilit', sinif: 'tam buyuk' })}</div>`}
            ${P.bolum('Parmak izi')}
            ${P.grup(P.anahtar({ ikon: 'parmak', ad: 'Parmak iziyle aç', alt: pin ? (a.biyo ? 'Açık: parmak izi okunmazsa PIN sorulur' : 'Kapalı: yalnız PIN ile açılır') : 'Önce PIN belirleyin', acik: a.biyo, e: 'ay-biyo' }))}
            ${P.bolum('Otomatik kilit', '', 'Uygulamadan çıkıp dönünce ne kadar sonra PIN istensin?')}
            ${pin ? `<div class="ic">${P.cipler([[0, 'Hemen'], [1, '1 dakika'], [5, '5 dakika'], [15, '15 dakika'], [30, '30 dakika']], a.kilitSure, 'ay-kilitsure', { ad: 'Otomatik kilit süresi' })}</div>` : P.serit('bilgi', 'PIN belirledikten sonra seçebilirsiniz.', { tur: 'bilgi' })}
            <div class="ic" style="padding-top:20px">${P.dugme('Şimdi kilitle', { tur: 'ikincil', e: 'ay-kilitle', ikon: 'kilit', sinif: 'tam' })}<p class="ikincil-yazi" style="margin-top:8px">${pin ? 'Alarm çalarsa PIN girmeden yanıtlayabilirsiniz.' : 'PIN yokken kilit ekranı dokununca açılır.'}</p></div>
            <div style="height:12px"></div>`;
        },
        geri() { if (G.mod) { G.mod = null; G.giris = ''; G.yeni = ''; G.hata = ''; K.ciz(); return false; } },
        kapandi() { G.mod = null; G.giris = ''; G.yeni = ''; G.hata = ''; },
    });
    K.eylem({
        'ay-pin-baslat': x => pinBaslat(x),
        'ay-pin': x => {
            if (G.bekle || !G.mod) return;
            G.hata = '';
            if (x === 's') G.giris = G.giris.slice(0, -1); else if (G.giris.length < 6) G.giris += x;
            K.ciz();
            if (G.giris.length === 6) { G.bekle = true; setTimeout(pinIsle, 180); }
        },
        'ay-biyo': () => {
            const a = K.s.ayar;
            if (a.biyo) { a.biyo = false; K.yenile(); K.snack('Parmak iziyle açma kapatıldı.'); return; }
            if (!a.pin) {
                sheetAc({ baslik: 'Önce PIN belirleyin', dikey: true, icerik: '<p>Parmak izi PIN’in yanında çalışır: parmak izi okunmazsa telefonu PIN ile açarsınız. Bu yüzden önce bir PIN gerekir.</p>', alt: `${P.dugme('PIN belirle', { e: 'ay-pin-ilk' })}${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}` });
                return;
            }
            sheetAc({ baslik: 'Parmak izinizi doğrulayın', dikey: true, icerik: `<div class="ay-dlg-ikon" style="width:88px;height:88px;margin:4px auto 12px">${P.ikon('parmak', 46)}</div><p style="text-align:center">Parmağınızı telefonun sensörüne koyun.</p>`, alt: `${P.dugme('Parmağı okut', { e: 'ay-biyo-tamam', ikon: 'parmak' })}${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}` });
        },
        'ay-biyo-tamam': () => { K.s.ayar.biyo = true; K.sheetKapat(true); K.yenile(); K.snack('Parmak iziyle açma açık.'); },
        'ay-pin-ilk': () => { K.sheetKapat(true); pinBaslat('koy'); },
        'ay-kilitsure': v => { K.s.ayar.kilitSure = +v; K.yenile(); },
        'ay-kilitle': () => K.kilitle(),
    });
    /* Uygulamadan çıkıp dönünce, seçilen süre dolduysa kilitle (3 saniyeden kısa ayrılık kilitlemez) */
    let gizlendi = null;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { gizlendi = Date.now(); return; }
        if (!gizlendi) return;
        const sn = (Date.now() - gizlendi) / 1000; gizlendi = null;
        const a = K.s && K.s.ayar;
        if (a && a.pin && !K.kilitli && !K.alarmDurum && sn >= 3 && sn >= (a.kilitSure || 0) * 60) K.kilitle();
    });

    /* ============================================================
       TIBBİ KİMLİK
       ============================================================ */
    const KANLAR = ['A Rh+', 'A Rh-', 'B Rh+', 'B Rh-', 'AB Rh+', 'AB Rh-', '0 Rh+', '0 Rh-'];
    const yeniK = { ad: '', yakinlik: '', tel: '', hata: {} };
    let sonKayit = null, sonKayitMs = 0;
    const kim = () => K.s.kimlik;
    const parcala = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
    const kaydetti = () => { sonKayit = K.saatYaz(K.simdi()); sonKayitMs = Date.now(); K.yenile(); };
    const hayati = () => K.s.ilaclar.filter(i => i.aktif && i.kritik);

    function kimlikKart() {
        const k = kim(), al = parcala(k.alerji), hs = parcala(k.hastalik), hy = hayati();
        return `<article class="ay-kimlik" aria-label="Acil tıbbi kimlik kartı önizlemesi"><div class="ay-k-bant">${P.ikon('kalp', 18)}Acil tıbbi kimlik</div><div class="ay-k-ic">
            <div class="ay-k-ust"><div class="ay-k-ad">${kac(K.s.kullanici.ad || 'Girilmemiş')}</div><div class="ay-kan"><small>Kan grubu</small>${k.kan ? `<b>${kac(k.kan)}</b>` : '<b style="font-size:var(--y15)">Girilmemiş</b>'}</div></div>
            <div><div class="ay-k-baslik">Alerjiler</div>${al.length ? `<div class="ay-k-etiketler">${al.map(x => `<span class="ay-k-etiket">${P.ikon('uyari', 16)}${kac(x)}</span>`).join('')}</div>` : '<div class="ay-k-yok">Girilmemiş</div>'}</div>
            <div><div class="ay-k-baslik">Hastalıklar</div>${hs.length ? `<div style="font-weight:600">${kac(hs.join(', '))}</div>` : '<div class="ay-k-yok">Girilmemiş</div>'}</div>
            <div><div class="ay-k-baslik">Kullandığı hayati ilaçlar</div>${hy.length ? `<div style="font-weight:600">${kac(hy.map(i => `${i.ad}${i.guc ? ' ' + i.guc : ''}`).join(', '))}</div>` : '<div class="ay-k-yok">Girilmemiş</div>'}</div>
            ${k.not ? `<div><div class="ay-k-baslik">Tıbbi not</div><div style="font-weight:600;overflow-wrap:anywhere">${kac(k.not)}</div></div>` : ''}
            <div><div class="ay-k-baslik">Acil kişiler</div>${k.kisiler.length ? k.kisiler.map(c => `<div class="ay-k-kisi"><span class="orta"><b>${kac(c.ad)} (${kac(kisaAd(c.yakinlik))})</b>${kac(c.tel)}</span>${P.dugme('Ara', { tur: 'ikincil', kucuk: 1, sinif: 'kucuk', e: 'demo-dis', x: 'telefon uygulaması' })}</div>`).join('') : '<div class="ay-k-yok">Girilmemiş</div>'}</div>
            ${P.dugme('112 acil çağrı yap', { tur: 'tehlike', e: 'demo-dis', x: 'telefon uygulaması (112 araması)', ikon: 'telefon', sinif: 'tam' })}
        </div></article>`;
    }

    K.ekran('kimlik', {
        altli: true,
        ciz() {
            const k = kim(), h = yeniK.hata, kisiler = k.kisiler;
            return `${P.ust('Tıbbi kimlik', { alt: 'Acil durumda ilk yardım ekibi için' })}
            ${P.bolum('İlk yardım ekibi böyle görür')}
            ${kimlikKart()}
            <p class="ikincil-yazi" role="status" style="margin:10px 20px 14px">${sonKayit ? `Kaydedildi ${sonKayit}. Kart güncel.` : 'Değişiklikler anında kaydedilir.'}</p>${P.serit('bilgi', 'Bu kart telefon kilitliyken görünmez. 112 ekiplerinin görebilmesi için bilgilerinizi telefonunuzun kendi acil durum bilgilerine de ekleyin.', { tur: 'bilgi' })}
            ${P.bolum('Kan grubu')}
            <div class="ic"><div class="cipler" role="radiogroup" aria-label="Kan grubu">${KANLAR.map(x => P.cip(x.replace('-', '−'), k.kan === x, { e: 'ay-ki-kan', x })).join('')}</div></div>
            ${P.bolum('Sağlık bilgileri')}
            <div class="ic">${P.alan('Alerjiler (virgülle ayırın)', 'ki-alerji', k.alerji, { g: 'ay-ki-alerji', yer: 'Penisilin, arı sokması' })}${P.alan('Hastalıklar (virgülle ayırın)', 'ki-hastalik', k.hastalik, { g: 'ay-ki-hastalik', yer: 'Tansiyon, diyabet, astım' })}${P.alan('Tıbbi not', 'ki-not', k.not, { g: 'ay-ki-not', cok: true, yer: 'Kalp pili var, sol diz protezi gibi' })}</div>
            ${P.bolum('Acil kişiler', `${kisiler.length} kişi`)}
            ${kisiler.length ? P.grup(kisiler.map((c, i) => P.satir({ on: P.avatar(c.ad, 44), ad: c.ad, alt: `${c.yakinlik}, ${c.tel}`, sag: P.ikonDugme('cop', `${c.ad} kişisini sil`, { sinif: 'tehlike', e: 'ay-ki-sil', x: i }) }))) : `<p class="aciklama" style="margin-top:0">Kimse eklenmedi. Acil durumda aranacak en az bir kişi ekleyin.</p>`}
            <div class="grup" style="margin-top:12px"><div class="satir-ek"><div style="font-weight:700;font-size:var(--y17);margin-bottom:12px">Yeni kişi ekle</div>
                ${P.alan('Ad soyad', 'ki-k-ad', yeniK.ad, { g: 'ay-ki-k-ad', yer: 'Örn: Elif Yılmaz', hata: h.ad })}${P.alan('Yakınlık', 'ki-k-yak', yeniK.yakinlik, { g: 'ay-ki-k-yak', yer: 'Eşim, kızım, komşum' })}${P.alan('Telefon', 'ki-k-tel', yeniK.tel, { g: 'ay-ki-k-tel', kip: 'tel', tur: 'tel', yer: '0555 123 45 67', hata: h.tel, enter: 'ay-ki-ekle' })}
                ${P.dugme('Kişiyi ekle', { tur: 'ikincil', e: 'ay-ki-ekle', ikon: 'arti', sinif: 'tam' })}</div></div>
            <div style="height:calc(60px * var(--o))"></div>`;
        },
        alt: () => P.dugme('Bitti', { e: 'geri', sinif: 'tam' }),
        kapandi() { sonKayit = null; Object.assign(yeniK, { ad: '', yakinlik: '', tel: '', hata: {} }); },
    });
    K.eylem({
        'ay-ki-kan': x => { kim().kan = kim().kan === x ? '' : x; kaydetti(); },
        'ay-ki-alerji': v => { kim().alerji = v; kaydetti(); },
        'ay-ki-hastalik': v => { kim().hastalik = v; kaydetti(); },
        'ay-ki-not': v => { kim().not = v; kaydetti(); },
        'ay-ki-k-ad': v => { yeniK.ad = v; if (yeniK.hata.ad) { yeniK.hata.ad = ''; K.ciz(); } },
        'ay-ki-k-yak': v => { yeniK.yakinlik = v; },
        'ay-ki-k-tel': v => { yeniK.tel = v; if (yeniK.hata.tel) { yeniK.hata.tel = ''; K.ciz(); } },
        'ay-ki-ekle': () => {
            const ad = yeniK.ad.trim(), tel = yeniK.tel.trim(), h = {};
            if (!ad) h.ad = 'Kişinin adını yazın.';
            if (!tel) h.tel = 'Telefon numarasını yazın.'; else if (!telGecerli(tel)) h.tel = 'Geçerli bir numara yazın (örn. 0555 123 45 67).';
            if (h.ad || h.tel) { yeniK.hata = h; K.ciz(); const e = document.getElementById(h.ad ? 'ki-k-ad' : 'ki-k-tel'); if (e) e.focus(); return; }
            kim().kisiler.push({ ad, yakinlik: yeniK.yakinlik.trim() || 'Yakını', tel: telBicim(tel) });
            Object.assign(yeniK, { ad: '', yakinlik: '', tel: '', hata: {} });
            kaydetti(); K.snack(`${ad} acil kişilere eklendi.`);
        },
        'ay-ki-sil': i => {
            const sira = +i, [kisi] = kim().kisiler.splice(sira, 1);
            if (!kisi) return;
            kaydetti();
            K.snack(`${kisi.ad} silindi.`, { eylem: 'Geri al', sure: 8, fn: () => { kim().kisiler.splice(Math.min(sira, kim().kisiler.length), 0, kisi); kaydetti(); } });
        },
    });

    /* ============================================================
       HESAP
       ============================================================ */
    let esitliyor = false, esitlemeHata = '';
    const ESIT_HATA = 'Eşitlenemedi: internet bağlantısı yok. Verileriniz telefonda duruyor; bağlantı gelince yeniden deneyin.';
    K.ekran('hesap', {
        canli: true,
        ciz() {
            const u = K.s.kullanici, a = K.s.ayar;
            const cevrimdisi = K.s.cevrimdisi ? `<div style="margin-bottom:12px">${P.serit('bulutkapali', 'İnternet yok. Eşitleme bağlantı gelince yapılabilir.', { tur: 'bilgi' })}</div>` : '';
            if (u.misafir) return `${P.ust('Hesap bilgileri')}${cevrimdisi}
                ${P.bos('Giriş yapmadınız', 'Verileriniz yalnız bu telefonda duruyor. Giriş yaparsanız yakınlarınız sizi izleyebilir ve verileriniz yedeklenir.', `<div style="display:grid;gap:10px;width:100%;margin-top:10px">${P.dugme('Giriş yap', { e: 'git', x: 'giris', sinif: 'tam' })}${P.dugme('Hesap aç', { tur: 'ikincil', e: 'git', x: 'kayit', sinif: 'tam' })}</div>`, `<span class="ay-dlg-ikon" style="width:72px;height:72px">${P.ikon('kisi', 38)}</span>`)}
                ${P.grup(P.satir({ ikon: 'bulutkapali', ad: 'Bulut eşitlemesi', alt: 'Kapalı: veriler yalnız bu telefonda' }))}`;
            return `${P.ust('Hesap bilgileri')}${cevrimdisi}
            <div class="ay-profil">${P.avatar(u.ad, 72)}<span class="etiket" style="margin-top:10px">${K.s.premium ? 'Premium plan' : 'Ücretsiz plan'}</span></div>
            ${P.bolum('Bilgileriniz')}
            ${P.grup([
                P.satir({ ikon: 'kisi', ad: 'Ad', alt: u.ad, e: 'ay-ad-duzenle', ok: false, sag: P.ikon('kalem', 20) }),
                P.satir({ ikon: 'eposta', ad: 'E-posta', alt: u.eposta || 'E-posta belirtilmemiş' }),
                P.satir({ ikon: 'telefon', ad: 'Telefon numarası', alt: u.tel || 'Numara eklenmedi. Yakınlarınız sizi arayabilsin diye ekleyin.', e: 'ay-tel-duzenle', ok: false, sag: u.tel ? P.ikon('kalem', 20) : '<span class="etiket">Ekle</span>' }),
            ])}
            ${P.bolum('Bulut')}
            ${esitlemeHata ? `<div style="margin-bottom:12px">${P.serit('uyari', esitlemeHata, { tur: 'tehlike' })}</div>` : ''}
            ${P.grup(P.satir({ ikon: a.bulut ? 'bulut' : 'bulutkapali', ad: 'Bulut eşitlemesi', alt: esitliyor ? 'Eşitleniyor' : a.bulut ? `Son eşitleme: ${esitlemeYazi()}` : 'Kapalı: veriler yalnız bu telefonda' }))}
            <div class="ic" style="padding-top:14px">${P.dugme(esitliyor ? 'Eşitleniyor' : 'Şimdi eşitle', { e: 'ay-esitle', ikon: 'yenile', kapali: esitliyor, sinif: 'tam' })}</div>
            ${P.bolum('Oturum')}
            ${P.grup([P.satir({ ikon: 'cikis', ad: 'Oturumu kapat', e: 'ay-cikis', tehlike: true, ok: false }), P.satir({ ikon: 'cop', ad: 'Hesabımı ve verilerimi sil', alt: 'Kalıcıdır, geri alınamaz', e: 'ay-hesap-sil', tehlike: true, ok: false })])}
            <div style="height:12px"></div>`;
        },
    });
    function adSheet() {
        D.ad = K.s.kullanici.ad; D.adHata = '';
        sheetAc({
            baslik: 'Adınızı değiştirin',
            icerik: () => `<div class="ic">${P.alan('Ad soyad', 'ay-ad', D.ad, { g: 'ay-ad-g', enCok: 40, yer: 'Örn: Enes Demir', hata: D.adHata })}</div>`,
            alt: `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Kaydet', { e: 'ay-ad-kaydet' })}`,
        });
    }
    function telSheet() {
        const u = K.s.kullanici; D.tel = u.tel || ''; D.telHata = '';
        sheetAc({
            baslik: u.tel ? 'Telefon numarasını güncelle' : 'Telefon numarası ekle', dikey: true,
            icerik: () => `<p>Yakınlarınızın sizi doğrudan arayabilmesi için numaranızı girin.</p><div class="ic">${P.alan('Telefon numarası', 'ay-tel', D.tel, { g: 'ay-tel-g', kip: 'tel', tur: 'tel', yer: '0555 123 45 67', hata: D.telHata })}<p class="ikincil-yazi" style="margin:-8px 0 4px" id="ay-tel-yazim">${D.tel && telGecerli(D.tel) ? `Yazılışı: ${kac(telBicim(D.tel))}` : ''}</p></div>`,
            alt: `${P.dugme('Kaydet', { e: 'ay-tel-kaydet' })}${u.tel ? P.dugme('Numarayı sil', { tur: 'tehlike-cizgi', e: 'ay-tel-sil' }) : ''}${P.dugme('Vazgeç', { tur: 'metin', e: 'sheet-kapat' })}`,
        });
    }
    K.eylem({
        'ay-ad-duzenle': () => adSheet(),
        'ay-ad-g': v => { D.ad = v; },
        'ay-ad-kaydet': () => {
            const v = D.ad.trim();
            if (!v) { D.adHata = 'Lütfen adınızı yazın.'; K.sheetCiz(); return; }
            if (v.length < 2) { D.adHata = 'Adınız en az 2 karakter olmalı.'; K.sheetCiz(); return; }
            K.s.kullanici.ad = v; K.sheetKapat(true); K.yenile(); K.snack('Adınız güncellendi.');
        },
        'ay-tel-duzenle': () => telSheet(),
        'ay-tel-g': v => { D.tel = v; D.telHata = ''; const y = document.getElementById('ay-tel-yazim'); if (y) y.textContent = v && telGecerli(v) ? `Yazılışı: ${telBicim(v)}` : ''; },
        'ay-tel-kaydet': () => {
            const v = D.tel.trim();
            if (!v || !telGecerli(v)) { D.telHata = 'Geçerli bir telefon numarası yazın (örn. 0555 123 45 67).'; K.sheetCiz(); return; }
            K.s.kullanici.tel = telBicim(v); K.sheetKapat(true); K.yenile(); K.snack('Telefon numarası kaydedildi.');
        },
        'ay-tel-sil': () => {
            const onceki = K.s.kullanici.tel; K.s.kullanici.tel = ''; K.sheetKapat(true); K.yenile();
            K.snack('Telefon numarası silindi.', { eylem: 'Geri al', sure: 8, fn: () => { K.s.kullanici.tel = onceki; K.yenile(); } });
        },
        'ay-esitle': async () => {
            if (esitliyor) return;
            const a = K.s.ayar;
            if (K.s.kullanici.misafir) { K.bilgi('Eşitleme kapalı', 'Bulut eşitlemesi için hesabınızla giriş yapın.'); return; }
            if (!a.bulut) {
                const ok = await rizaSor('bulut');
                if (!ok) { K.snack('İzin verilmedi. Veriler yalnız bu telefonda kalır.'); return; }
                a.bulut = true; a.bulutKopya = true; K.kaydet();
            }
            if (K.s.cevrimdisi) { esitlemeHata = ESIT_HATA; K.ciz(); K.snack('İnternet yok, eşitlenemedi.'); return; }
            esitlemeHata = ''; esitliyor = true; K.ciz();
            setTimeout(() => {
                esitliyor = false;
                if (K.s.cevrimdisi) { esitlemeHata = ESIT_HATA; K.ciz(); K.snack('İnternet yok, eşitlenemedi.'); return; }
                K.s.ayar.sonEsitleme = K.simdi().toISOString(); K.yenile(); K.snack('Verileriniz buluta yedeklendi.');
            }, 1400);
        },
        'ay-riza': x => { if (rizaSon) rizaSon(x === '1'); },
    });
})();
