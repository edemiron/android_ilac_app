/* Örnek veri. Kişiler ve kayıtlar uydurmadır; ilaç bilgisi tıbbi tavsiye değildir. */
(function () {
    const K = window.K;
    K.SURUM = 3;

    /* Vurgu paletleri: vurgu değerleri mobile/src/theme/palettes.ts ile aynı; kutu tonları bu tasarımla gelir. */
    K.PALETLER = {
        nane: { ad: 'Nane', a: '#0C8379', k: '#14B8A6', kutu: '#0d403b', kapak: '#19605a', kapak2: '#3f9d92', goz: '#072925', yazi2: '#c4e0db', aldim: '#c9f4e9' },
        okyanus: { ad: 'Okyanus', a: '#0B7CB0', k: '#38BDF8', kutu: '#0b3b54', kapak: '#165a7c', kapak2: '#4596bf', goz: '#062536', yazi2: '#c3dded', aldim: '#cdecfb' },
        gunbatimi: { ad: 'Gün Batımı', a: '#C35305', k: '#FB923C', kutu: '#54260a', kapak: '#7c3c14', kapak2: '#c4733c', goz: '#371703', yazi2: '#f0d6c4', aldim: '#ffe2cc' },
        orman: { ad: 'Orman', a: '#04855D', k: '#34D399', kutu: '#0b3f2e', kapak: '#176149', kapak2: '#409b78', goz: '#06281d', yazi2: '#c5e2d5', aldim: '#cdf5e1' },
        lavanta: { ad: 'Lavanta', a: '#8553F5', k: '#B7A1FC', kutu: '#33236a', kapak: '#4f3b95', kapak2: '#8a74d6', goz: '#201447', yazi2: '#dcd3f7', aldim: '#e7deff' },
        kiraz: { ad: 'Kiraz', a: '#E11D48', k: '#FB7185', kutu: '#581229', kapak: '#80233f', kapak2: '#c25a78', goz: '#390818', yazi2: '#f3cdd7', aldim: '#ffdde4' },
    };

    /* Aynı sonucu veren sözde rastgele sayı: geçmiş her açılışta aynı görünsün */
    const rnd = tohum => { let h = 2166136261; for (const c of tohum) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

    const AYAR = () => ({
        tema: 'acik', palet: 'nane', kolay: false, dil: 'tr', melodi: 'soft_chime', ses: 80, tamEkran: true,
        erteleDk: 5, erteleMax: 3, adGizle: false, uyanma: '08:00', uyku: '23:00', gece: false, geceBas: '23:00', geceBit: '07:00',
        tts: { acik: true, ad: true, doz: true, talimat: true, hiz: 0.95, ton: 1, tekrar: 1 },
        pin: null, biyo: false, kilitSure: 1, yz: true, bulut: true, yaziOlcek: 1,
    });

    K.ornekVeri = tur => {
        const bugunD = new Date();
        const bugun = K.gunAnahtari(bugunD);
        /* Örnek gün 12:58:30'da başlar: 13:00 alarmı kullanıcı ekranı incelerken gerçekten çalar */
        const bas = new Date(bugunD.getFullYear(), bugunD.getMonth(), bugunD.getDate(), 12, 58, 30);
        const eski = K.gunEkle(bugun, -84);
        const s = {
            surum: K.SURUM, kayma: bas.getTime() - Date.now(), kurulum: tur !== 'ilk',
            kullanici: { ad: 'Ayşe Yılmaz', eposta: 'ayse@ornek.com', tel: '0555 000 00 00', misafir: false },
            ilaclar: [], kayit: {}, ertele: {}, ayar: AYAR(),
            izin: { bildirim: true, alarm: true, pil: true, tamEkran: true, konum: false, kamera: false },
            bakicilar: [], davetler: [], hastalar: [], receteler: [], vital: [], bildirimler: [],
            kimlik: { kan: '', alerji: '', hastalik: '', not: '', kisiler: [] },
            cevrimdisi: false, premium: false, sktGoruldu: false,
        };
        if (tur === 'ilk') { s.kullanici = { ad: '', eposta: '', tel: '', misafir: true }; s.izin = { bildirim: false, alarm: false, pil: false, tamEkran: false, konum: false, kamera: false }; s.ayar.bulut = false; s.ayar.yz = false; return s; }

        const I = (id, ad, etken, guc, form, renk, renk2, saatler, talimat, stok, ek = {}) => ({
            id, ad, etken, guc, form, renk, renk2, adet: 1, saatler, talimat, stokAcik: true, stok, kutuAdet: 30, esik: 5, aktif: true, kritik: false,
            takvim: { tur: 'hergun' }, baslangic: eski, bitis: null, skt: K.gunEkle(bugun, 380), kategori: 'other', titresim: 'default', ...ek,
        });
        s.ilaclar = [
            I('beloc', 'Beloc Zok', 'metoprolol', '50 mg', 'tablet', '#f4f1ea', '#c9c3b5', ['08:00'], 'after_meal', 24, { kategori: 'heart', kritik: true, kutuAdet: 28 }),
            I('glifor', 'Glifor', 'metformin', '1000 mg', 'oval', '#ffffff', '#c7d0d6', ['08:00', '20:00'], 'after_meal', 41, { kategori: 'diabetes', kutuAdet: 60 }),
            I('coraspin', 'Coraspin', 'asetilsalisilik asit', '100 mg', 'tablet', '#f7a8b8', '#d9738a', ['13:00'], 'after_meal', 4, { kategori: 'heart' }),
            I('ator', 'Ator', 'atorvastatin', '20 mg', 'oval', '#ffd76a', '#d9a520', ['22:00'], 'any_time', 18, { kategori: 'heart', skt: K.gunEkle(bugun, 21) }),
            I('dvit', 'D vitamini', 'kolekalsiferol', '', 'damla', '#f6a53c', '#c87412', ['13:00'], 'with_meal', 160, { kategori: 'vitamin', adet: 3, kutuAdet: 300, esik: 30 }),
            I('parol', 'Parol', 'parasetamol', '500 mg', 'kapsul', '#ef5b5b', '#ffffff', ['09:00', '21:00'], 'after_meal', 12, { kategori: 'painkiller', aktif: false, kutuAdet: 20 }),
        ];
        /* 84 günlük geçmiş: akşam dozları daha çok kaçıyor, son iki hafta daha düzenli */
        for (let g = 84; g >= 1; g--) {
            const t = K.gunEkle(bugun, -g);
            for (const i of s.ilaclar) {
                if (i.id === 'parol' && !(g > 30 && g < 41)) continue;
                for (const saat of i.saatler) {
                    const r = rnd(i.id + t.slice(5) + saat + g);
                    const dl = K.dilim(saat);
                    let kacma = { sabah: 0.03, ogle: 0.07, aksam: 0.2, gece: 0.09 }[dl];
                    if (g <= 3) kacma = 0; else if (g < 14) kacma *= 0.55;
                    const d = r < kacma ? 'kacti' : r < kacma + 0.02 && g > 3 ? 'atlandi' : 'alindi';
                    const gec = Math.floor(r * 17);
                    const tt = K.tarihten(t); tt.setHours(0, K.saatDk(saat) + gec, 0, 0);
                    s.kayit[`${i.id}|${t}|${saat}`] = d === 'kacti' ? { d, t: null } : d === 'atlandi' ? { d, t: tt.toISOString(), neden: 'forgot', kim: 'ben' } : { d, t: tt.toISOString(), kim: 'ben' };
                }
            }
        }
        const sabah = new Date(bas); sabah.setHours(8, 4, 0, 0);
        s.kayit[`beloc|${bugun}|08:00`] = { d: 'alindi', t: sabah.toISOString(), kim: 'ben' };
        s.kayit[`glifor|${bugun}|08:00`] = { d: 'alindi', t: sabah.toISOString(), kim: 'ben' };

        const once = (sa, dk) => { const d = new Date(bas); d.setHours(sa, dk, 0, 0); return d.toISOString(); };
        const dun = (sa, dk) => { const d = new Date(bas); d.setDate(d.getDate() - 1); d.setHours(sa, dk, 0, 0); return d.toISOString(); };
        s.bildirimler = [
            { id: 'b1', tur: 'stok', baslik: 'Coraspin azalıyor', metin: '4 tablet kaldı, 4 gün yeter.', t: once(9, 0), okundu: false },
            { id: 'b2', tur: 'alindi', baslik: 'Beloc Zok alındı', metin: 'Planlanan saat 08:00', t: once(8, 4), okundu: true },
            { id: 'b3', tur: 'alindi', baslik: 'Glifor alındı', metin: 'Planlanan saat 08:00', t: once(8, 4), okundu: true },
            { id: 'b4', tur: 'bakici', baslik: 'Elif takviminize baktı', metin: 'Kızınız günlük özeti gördü.', t: dun(21, 40), okundu: true },
            { id: 'b5', tur: 'alindi', baslik: 'Ator alındı', metin: 'Planlanan saat 22:00', t: dun(22, 6), okundu: true },
        ];
        s.bakicilar = [{ id: 'elif', ad: 'Elif Yılmaz', yakinlik: 'Kızım', eposta: 'elif@ornek.com', izin: { uyari: true, takvim: true, gecmis: true } }];
        s.davetler = [{ id: '53DD4F', eposta: 'murat@ornek.com', bitis: K.gunEkle(bugun, 5) }];
        const H = (ad, guc, form, renk, renk2, saat, durum, t) => ({ ad, guc, form, renk, renk2, adet: 1, saat, durum, t });
        s.hastalar = [
            { id: 'anne', ad: 'Fatma Demir', yakinlik: 'Annem', bas: 'FD', tel: '0555 000 00 01', uyum: 91, son: '3 dakika önce', izin: { uyari: true, takvim: true, gecmis: true },
                dozlar: [H('Delix', '5 mg', 'tablet', '#f3e58b', '#c9b545', '08:30', 'alindi', '08:41'), H('Euthyrox', '50 mcg', 'tablet', '#ffffff', '#c7d0d6', '07:00', 'alindi', '07:05'), H('Calcimax D3', '', 'tablet', '#e9eef0', '#b9c4c9', '12:30', 'gecikti', null), H('Ator', '10 mg', 'oval', '#ffd76a', '#d9a520', '22:00', 'bekliyor', null)] },
            { id: 'baba', ad: 'Hasan Demir', yakinlik: 'Babam', bas: 'HD', tel: '0555 000 00 02', uyum: 97, son: '20 dakika önce', izin: { uyari: true, takvim: true, gecmis: false },
                dozlar: [H('Coraspin', '100 mg', 'tablet', '#f7a8b8', '#d9738a', '09:00', 'alindi', '09:02'), H('Norvasc', '5 mg', 'tablet', '#ffffff', '#c7d0d6', '09:00', 'alindi', '09:02'), H('Xatral', '10 mg', 'oval', '#f4f1ea', '#c9c3b5', '21:00', 'bekliyor', null)] },
        ];
        s.receteler = [
            { id: 'r1', ad: 'Kalp ve tansiyon ilaçları', doktor: 'Dr. Selin Aksoy', bitis: K.gunEkle(bugun, 12), ilaclar: ['Beloc Zok', 'Coraspin', 'Ator'] },
            { id: 'r2', ad: 'Şeker ilacı', doktor: 'Dr. Kerem Uslu', bitis: K.gunEkle(bugun, 47), ilaclar: ['Glifor'] },
        ];
        s.vital = [{ id: 'v1', t: once(8, 30), buyuk: 128, kucuk: 82, nabiz: 71, seker: 118, belirti: '', siddet: 0, not: '' }];
        s.kimlik = { kan: 'A Rh+', alerji: 'Penisilin', hastalik: 'Tansiyon, tip 2 diyabet', not: '', kisiler: [{ ad: 'Elif Yılmaz', yakinlik: 'Kızım', tel: '0555 000 00 03' }] };
        return s;
    };

    /* İlaç ekleme önerileri (örnek katalog) */
    K.KATALOG = [
        { ad: 'Parol', etken: 'parasetamol', guc: '500 mg', form: 'tablet', renk: '#ffffff', renk2: '#c7d0d6', uretici: 'Örnek kayıt' },
        { ad: 'Majezik', etken: 'flurbiprofen', guc: '100 mg', form: 'tablet', renk: '#8fc7ef', renk2: '#4f93c4' },
        { ad: 'Delix', etken: 'ramipril', guc: '5 mg', form: 'tablet', renk: '#f3e58b', renk2: '#c9b545' },
        { ad: 'Augmentin', etken: 'amoksisilin', guc: '1000 mg', form: 'oval', renk: '#ffffff', renk2: '#c7d0d6' },
        { ad: 'Nexium', etken: 'esomeprazol', guc: '40 mg', form: 'kapsul', renk: '#b48ad8', renk2: '#f2d26b' },
        { ad: 'Euthyrox', etken: 'levotiroksin', guc: '50 mcg', form: 'tablet', renk: '#ffffff', renk2: '#c7d0d6' },
        { ad: 'Aspirin', etken: 'asetilsalisilik asit', guc: '100 mg', form: 'tablet', renk: '#ffffff', renk2: '#c7d0d6' },
        { ad: 'Coumadin', etken: 'varfarin', guc: '5 mg', form: 'tablet', renk: '#f3a6b4', renk2: '#cc6a7e' },
        { ad: 'Ventolin', etken: 'salbutamol', guc: '100 mcg', form: 'inhaler', renk: '#5aa9e0', renk2: '#2b6d9f' },
        { ad: 'Magnezyum', etken: 'magnezyum', guc: '365 mg', form: 'sase', renk: '#9bd3b4', renk2: '#4f9b75' },
        { ad: 'B12 vitamini', etken: 'siyanokobalamin', guc: '1000 mcg', form: 'tablet', renk: '#ef7f8d', renk2: '#c44a5a' },
    ];
    /* Etkileşim örnekleri: yalnız ekranın nasıl çalıştığını gösterir */
    K.ETKILESIM = [
        ['asetilsalisilik asit', 'varfarin', 'yuksek', 'Birlikte kullanım kanama riskini artırabilir.'],
        ['asetilsalisilik asit', 'flurbiprofen', 'yuksek', 'Birlikte kullanım mide ve bağırsak kanaması riskini artırabilir.'],
        ['metoprolol', 'salbutamol', 'orta', 'Metoprolol, salbutamolün etkisini azaltabilir.'],
        ['levotiroksin', 'magnezyum', 'orta', 'Magnezyum, levotiroksinin emilimini azaltabilir.'],
    ];
    K.etkilesimBul = etkenler => { const r = []; for (const [a, b, d, m] of K.ETKILESIM) if (etkenler.includes(a) && etkenler.includes(b)) r.push({ a, b, duzey: d, metin: m }); return r; };
    K.KATEGORI = { painkiller: 'Ağrı kesici', vitamin: 'Vitamin ve takviye', heart: 'Kalp ve tansiyon', nervous: 'Sinir sistemi', antibiotic: 'Antibiyotik', respiratory: 'Solunum', digestive: 'Sindirim', diabetes: 'Diyabet', bone: 'Kemik ve eklem', other: 'Diğer' };
    K.FORMLAR = [['tablet', 'Yuvarlak tablet'], ['oval', 'Oval tablet'], ['kapsul', 'Kapsül'], ['surup', 'Şurup'], ['damla', 'Damla'], ['igne', 'İğne'], ['krem', 'Krem'], ['sprey', 'Sprey'], ['inhaler', 'İnhaler'], ['sase', 'Saşe'], ['flaster', 'Flaster'], ['fitil', 'Fitil'], ['diger', 'Diğer']];
    K.BIRIM.oval = 'tablet';
    K.HAPRENK = [['#ffffff', '#c7d0d6', 'Beyaz'], ['#f4f1ea', '#c9c3b5', 'Krem'], ['#ffd76a', '#d9a520', 'Sarı'], ['#f6a53c', '#c87412', 'Turuncu'], ['#f7a8b8', '#d9738a', 'Pembe'], ['#ef5b5b', '#b53232', 'Kırmızı'], ['#8fc7ef', '#4f93c4', 'Mavi'], ['#9bd3b4', '#4f9b75', 'Yeşil'], ['#b48ad8', '#8058a8', 'Mor'], ['#b98a63', '#875c39', 'Kahverengi']];
})();
