/* Ortak parçalar: ikonlar, hap çizimleri, kutu, satır, düğme, çip... Hepsi HTML metni döndürür. */
(function () {
    const K = window.K;
    const P = (window.P = {});
    const kac = K.kac;

    /* ---------- İkonlar (24'lük, tek ton çizgi) ---------- */
    const YOL = {
        ev: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
        hap: '<rect x="2.6" y="8" width="18.8" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6"/>',
        takvim: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
        ayar: '<circle cx="8" cy="7" r="2.6"/><path d="M10.6 7H20M4 7h1.4"/><circle cx="16" cy="17" r="2.6"/><path d="M13.4 17H4M20 17h-1.4"/>',
        arti: '<path d="M12 5v14M5 12h14"/>', eksi: '<path d="M5 12h14"/>',
        zil: '<path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20.5a2.2 2.2 0 0 0 4 0"/>',
        kisiler: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 19.5c.4-3.6 2.9-5.5 6.2-5.5s5.800 1.900 6.200 5.500M16 5a3.300 3.300 0 0 1 0 6.200M18 14.300c1.900.8 3 2.600 3.200 5.200"/>',
        kisi: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.5-4 3.300-6 7.500-6s7 2 7.500 6"/>',
        kapat: '<path d="m6 6 12 12M18 6 6 18"/>', geri: '<path d="m14.500 5-7 7 7 7"/>', ileri: '<path d="m9.500 5 7 7-7 7"/>', asagi: '<path d="m5 9 7 7 7-7"/>',
        tik: '<path d="m5 12.500 4.800 4.800L19.500 7"/>',
        saat: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.200V12l3.200 2"/>',
        atla: '<path d="m5 6 9 6-9 6zM18.500 6v12"/>',
        ses: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>',
        sessiz: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
        kamera: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
        barkod: '<path d="M4 6v12M7 6v12M10.500 6v12M13 6v12M16.500 6v12M20 6v12"/>',
        kalem: '<path d="m4 20 1-4.500L16 4.500l3.500 3.500-11 11z"/>', cop: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/>',
        duraklat: '<path d="M8 5v14M16 5v14"/>', oynat: '<path d="m7 5 12 7-12 7z"/>',
        telefon: '<path d="M5 4h4l1.500 5-2.300 1.500a12 12 0 0 0 5.300 5.300L15 13.500l5 1.500v4a1.500 1.500 0 0 1-1.600 1.500C10.500 20 4 13.500 3.500 5.600A1.500 1.500 0 0 1 5 4z"/>',
        arama: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
        konum: '<path d="M12 21c4.500-4.700 6.800-8.200 6.800-11.200a6.800 6.800 0 0 0-13.600 0C5.200 12.800 7.500 16.300 12 21z"/><circle cx="12" cy="9.800" r="2.500"/>',
        eczane: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>',
        kilit: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',
        parmak: '<path d="M6 17c1-2 1-3.500 1-5a5 5 0 0 1 10 0c0 2.500-.2 4.500-1 7M9.800 19.500c1.400-2.500 1.500-5 1.500-7.500M4.500 13c0-1 0-1 .1-1.600A7.500 7.500 0 0 1 12 4.500c4 0 7.200 3 7.500 6.900M13 20.500c.6-1.500 1-3 1.200-5"/>',
        goz: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
        gozkapali: '<path d="M4 9c2 3 4.800 4.500 8 4.500S18 12 20 9M12 13.500V17M6.500 12.500 4.500 15.500M17.500 12.500l2 3"/>',
        bulut: '<path d="M7 18.500a4.500 4.500 0 0 1-.4-9A5.800 5.800 0 0 1 17.700 10 4.300 4.300 0 0 1 17 18.500z"/>',
        bulutkapali: '<path d="M8 18.500H7a4.500 4.500 0 0 1-.4-9M9.500 6.600A5.800 5.800 0 0 1 17.700 10a4.300 4.300 0 0 1 2.300 7M4 4l16 16"/>',
        paylas: '<circle cx="6" cy="12" r="2.500"/><circle cx="17.500" cy="6" r="2.500"/><circle cx="17.500" cy="18" r="2.500"/><path d="m8.300 10.900 7-3.700M8.300 13.100l7 3.700"/>',
        qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.500v2.500M20 14v2M14 20h2M19 19.500h1"/>',
        kopya: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 5.500a1.500 1.500 0 0 0-1.500-1.500H6A2 2 0 0 0 4 6v8a1.500 1.500 0 0 0 1.500 1.500"/>',
        belge: '<path d="M6 3.500h8l4.500 4.500v12.500H6zM14 3.500V8h4.500M9 12.500h6M9 16h6"/>',
        kutu: '<rect x="3.500" y="7" width="17" height="11" rx="3"/><path d="M9.200 7v11M14.800 7v11M3.500 11h17"/>',
        uyari: '<path d="M12 4 2.800 19.500h18.400zM12 10v4.500M12 17.200v.1"/>', bilgi: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.900v.1"/>',
        yenile: '<path d="M19.500 12A7.500 7.500 0 1 1 17 6.500L19.500 9M19.500 4.500V9H15"/>',
        ay: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', gunes: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',
        dil: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.500 3.500 5.300 3.500 8.500s-1 6-3.500 8.500c-2.500-2.500-3.500-5.300-3.500-8.500s1-6 3.500-8.500z"/>',
        palet: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.500-2.300-.6-1.500.3-2.700 2-2.700h2a3 3 0 0 0 3-3c0-5-3.800-9-8.500-9z"/><path d="M8 11v.1M11 7.500v.1M15.500 8.500v.1"/>',
        kalp: '<path d="M12 20S3.500 15 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6-8.500 11-8.500 11z"/>',
        mikrofon: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
        nota: '<circle cx="7" cy="17.500" r="2.800"/><circle cx="17" cy="15.500" r="2.800"/><path d="M9.800 17.500V6l10-2v11.500"/>',
        pil: '<rect x="3" y="7.500" width="15.500" height="9" rx="2.500"/><path d="M21 10.500v3M6 10.500v3M9 10.500v3"/>',
        yildiz: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
        cikis: '<path d="M13 4H5.500v16H13M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>', indir: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14"/>', yukle: '<path d="M12 15V4M7.500 8.500 12 4l4.500 4.500M5 19.500h14"/>',
        noktalar: '<path d="M12 5.500v.1M12 12v.1M12 18.500v.1" stroke-width="3.400"/>',
        eposta: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m4 7.500 8 6 8-6"/>', mesaj: '<path d="M4 5.500h16v11h-9L6.500 20v-3.500H4z"/>',
        etkilesim: '<circle cx="8.500" cy="12" r="5.500"/><circle cx="15.500" cy="12" r="5.500"/>',
        flas: '<path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z"/>', galeri: '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><circle cx="9" cy="10" r="1.700"/><path d="m4 17 5-4 3.500 3 3-2.500 4.500 4"/>',
        soru: '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.700a2.600 2.600 0 1 1 3.700 2.300c-.8.400-1.200.900-1.200 1.800M12 16.700v.1"/>',
        grafik: '<path d="M4 20h16M6.500 16v-5M12 16V5M17.500 16V9"/>', gozluk: '<circle cx="6.800" cy="14" r="3.300"/><circle cx="17.200" cy="14" r="3.300"/><path d="M10.100 13.500c1.200-.8 2.600-.8 3.800 0M3.500 13l1.700-6M20.500 13l-1.700-6"/>',
        siren: '<path d="M6 17v-4a6 6 0 0 1 12 0v4M4.500 20h15v-3h-15zM12 3V1.800M4.500 6 3.300 5M19.500 6l1.200-1"/>', kalkan: '<path d="M12 3.500 5 6v5.500c0 4.500 3 7.300 7 9 4-1.700 7-4.500 7-9V6z"/>', nabiz: '<path d="M3 12h4l2.500-6 4.500 12 2.500-6h4.500"/>',
        titresim: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.500 9v6M19.500 9v6"/>', yardim: '<circle cx="12" cy="12" r="8.500"/>',
        geri_al: '<path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11h-3"/>', google: '<path d="M20 12.200c0-.6 0-1-.1-1.500H12v3h4.600a4 4 0 0 1-4.600 3.200 4.900 4.900 0 1 1 3.200-8.600l2.200-2.200A8 8 0 1 0 20 12.200z"/>',
    };
    P.ikon = (ad, b = 24) => `<svg width="${b}" height="${b}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${YOL[ad] || YOL.yardim}</svg>`;

    /* ---------- Haplar: ilacın kendi biçimi ve rengi ---------- */
    P.hap = (i, b = 44) => {
        const r = i.renk || '#fff', g = i.renk2 || '#c7d0d6';
        const golge = '<ellipse cx="24" cy="42" rx="13" ry="2.200" fill="#000" opacity=".18"/>';
        const sekil = {
            tablet: `<circle cx="24" cy="25.500" r="14.500" fill="${g}"/><circle cx="24" cy="23" r="14.500" fill="${r}"/><path d="M14 23h20" stroke="${g}" stroke-width="2"/><path d="M13.500 18a12 12 0 0 1 9-6.500" stroke="#fff" stroke-width="2.400" stroke-linecap="round" fill="none" opacity=".8"/>`,
            oval: `<rect x="5.500" y="17" width="37" height="18" rx="9" fill="${g}"/><rect x="5.500" y="14.500" width="37" height="18" rx="9" fill="${r}"/><path d="M24 17.500v12" stroke="${g}" stroke-width="2"/><path d="M12 18.300h9" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".85"/>`,
            kapsul: `<g transform="rotate(-32 24 24)"><rect x="5" y="15.500" width="38" height="17" rx="8.500" fill="${r}"/><path d="M24 15.500h10.500a8.500 8.500 0 0 1 0 17H24z" fill="${g}"/><path d="M12 19.300h23" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".55"/></g>`,
            damla: `<path d="M24 8c6 8 11 13.500 11 20a11 11 0 0 1-22 0c0-6.500 5-12 11-20z" fill="${r}"/><path d="M18 27a6.500 6.500 0 0 0 4.500 7" stroke="#fff" stroke-width="2.600" stroke-linecap="round" fill="none" opacity=".75"/>`,
            surup: `<rect x="18" y="5" width="12" height="7" rx="2" fill="${g}"/><path d="M17 12h14l3 7v18a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V19z" fill="${r}"/><rect x="14" y="23" width="20" height="10" fill="#fff" opacity=".85"/>`,
            igne: `<g transform="rotate(-40 24 24)"><rect x="12" y="19" width="22" height="10" rx="2" fill="${r}"/><path d="M34 24h10M8 18v12M8 24h4" stroke="${g}" stroke-width="2.600"/><path d="M18 19v5M23 19v5M28 19v5" stroke="${g}" stroke-width="1.600"/></g>`,
            krem: `<path d="M15 8h18l-2.500 26h-13z" fill="${r}"/><rect x="18.500" y="34" width="11" height="7" rx="1.500" fill="${g}"/><path d="M19 17h10" stroke="${g}" stroke-width="3"/>`,
            sprey: `<path d="M18 8h9v6h-9zM12 9h6" stroke="${g}" stroke-width="3" fill="${g}"/><rect x="14" y="15" width="19" height="26" rx="5" fill="${r}"/><rect x="14" y="23" width="19" height="8" fill="#fff" opacity=".7"/>`,
            inhaler: `<path d="M17 6h13v16h6v16a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" fill="${r}"/><path d="M36 26h6v11h-6z" fill="${g}"/><rect x="19" y="6" width="9" height="9" rx="1" fill="${g}"/>`,
            sase: `<path d="M12 7h24v34H12z" fill="${r}"/><path d="M12 12h24" stroke="${g}" stroke-width="2.600" stroke-dasharray="3 2"/><circle cx="24" cy="26" r="6" fill="${g}"/>`,
            flaster: `<rect x="7" y="15" width="34" height="18" rx="9" transform="rotate(-28 24 24)" fill="${r}"/><rect x="18.500" y="18.500" width="11" height="11" rx="2" transform="rotate(-28 24 24)" fill="${g}"/>`,
            fitil: `<path d="M24 6c6 6 8 13 8 22v9a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4v-9c0-9 2-16 8-22z" fill="${r}"/><path d="M20 20v16" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".7"/>`,
            diger: `<rect x="9" y="13" width="30" height="26" rx="5" fill="${r}"/><path d="M24 20v12M18 26h12" stroke="${g}" stroke-width="3.500" stroke-linecap="round"/>`,
        };
        return `<svg class="hap" width="${b}" height="${b}" viewBox="0 0 48 48" aria-hidden="true">${golge}${sekil[i.form] || sekil.diger}</svg>`;
    };
    /* Hapı açık/koyu zeminde görünür kılan kutucuk */
    P.hapKutu = (i, b = 52) => `<span style="width:${b}px;height:${b}px;border-radius:${Math.round(b * 0.28)}px;background:var(--yuzey2);display:grid;place-items:center;flex:none">${P.hap(i, Math.round(b * 0.78))}</span>`;

    /* ---------- Göz işareti: durumun tek çizimi ---------- */
    const IM = { alindi: 'tik', dolu: 'tik' };
    const YZ = { kacti: '!', gecikti: '!', atlandi: '–', ertelendi: '·', simdi: '', bekliyor: '', gelecek: '', yok: '', bos: '', kismi: '½' };
    P.goz = (durum, b) => `<span class="goz-isaret ${durum}" ${b ? `style="width:${b}px;height:${b}px"` : ''} aria-hidden="true">${IM[durum] ? P.ikon('tik', Math.round((b || 24) * 0.66)) : YZ[durum] || ''}</span>`;
    P.durumEtiketi = (durum, yazi) => `<span class="etiket ${durum}">${kac(yazi || K.DURUM[durum])}</span>`;
    P.dozDurumYazi = d => (d.durum === 'alindi' && d.kayit && d.kayit.t ? `Alındı ${K.saatYaz(new Date(d.kayit.t))}` : d.durum === 'ertelendi' ? `${K.dkSaat(K.hedefDk(d))} için ertelendi` : K.DURUM[d.durum]);

    /* ---------- Yapı taşları ---------- */
    const veri = o => `${o.e ? `data-e="${o.e}"` : ''} ${o.x != null ? `data-x="${kac(o.x)}"` : ''} ${o.p ? `data-p='${kac(JSON.stringify(o.p))}'` : ''}`;
    P.ust = (baslik, { alt, geri = true, sag = '' } = {}) => `<header class="ust">${geri ? `<button class="ikon-dugme" data-e="geri" aria-label="Geri">${P.ikon('geri')}</button>` : ''}<div class="orta"><h1>${kac(baslik)}</h1>${alt ? `<p class="alt-yazi">${kac(alt)}</p>` : ''}</div>${sag}</header>`;
    P.ikonDugme = (ikon, etiket, o = {}) => `<button class="ikon-dugme ${o.sinif || ''}" ${veri(o)} aria-label="${kac(etiket)}">${P.ikon(ikon)}${o.nokta ? '<i class="nokta"></i>' : ''}</button>`;
    P.bolum = (baslik, ek = '', aciklama = '') => `<div class="bolum"><h2>${kac(baslik)}</h2>${ek ? `<span class="ek">${ek}</span>` : ''}</div>${aciklama ? `<p class="aciklama">${kac(aciklama)}</p>` : ''}`;
    P.grup = satirlar => `<div class="grup">${[].concat(satirlar).filter(Boolean).join('')}</div>`;
    /* satir: {ikon|on, ad, alt, sag, e, x, p, tehlike, ok, secili} */
    P.satir = o => {
        const t = o.e ? 'button' : 'div';
        return `<${t} class="satir ${o.tehlike ? 'tehlikeli' : ''} ${o.secili ? 'secili' : ''}" ${veri(o)} ${o.ek || ''}>${o.on || (o.ikon ? P.ikon(o.ikon) : '')}<span class="orta"><span class="ad" style="display:block">${kac(o.ad)}</span>${o.alt ? `<span class="alt-yazi" style="display:block">${o.altHtml ? o.alt : kac(o.alt)}</span>` : ''}</span>${o.sag ? `<span class="sag">${o.sag}</span>` : ''}${o.e && o.ok !== false ? P.ikon('ileri', 20) : ''}</${t}>`;
    };
    P.anahtar = o => `<button class="satir" role="switch" aria-checked="${!!o.acik}" ${veri(o)}>${o.ikon ? P.ikon(o.ikon) : ''}<span class="orta"><span class="ad" style="display:block">${kac(o.ad)}</span>${o.alt ? `<span class="alt-yazi" style="display:block">${kac(o.alt)}</span>` : ''}</span><span class="anahtar" aria-hidden="true">${o.acik ? P.ikon('tik', 14) : ''}</span></button>`;
    P.dugme = (yazi, o = {}) => `<button class="dugme ${o.tur || 'ana'} ${o.sinif || ''}" ${veri(o)} ${o.kapali ? 'disabled' : ''} ${o.stil ? `style="${o.stil}"` : ''}>${o.ikon ? P.ikon(o.ikon, 22) : ''}<span>${kac(yazi)}</span></button>`;
    P.cip = (yazi, secili, o = {}) => `<button class="cip ${secili ? 'secili' : ''}" role="${o.coklu ? 'checkbox' : 'radio'}" aria-checked="${!!secili}" ${veri(o)}>${P.goz(secili ? 'dolu' : 'bos')}${o.on || ''}<span>${kac(yazi)}</span></button>`;
    P.cipler = (liste, secili, e, o = {}) => `<div class="${o.yatay ? 'yatay' : 'cipler'}" role="radiogroup" ${o.ad ? `aria-label="${kac(o.ad)}"` : ''}>${liste.map(([x, y]) => P.cip(y, x === secili || String(x) === String(secili), { e, x })).join('')}</div>`;
    P.segment = (liste, secili, e, ad = 'Görünüm') => `<div class="segment" role="tablist" aria-label="${kac(ad)}">${liste.map(([x, y]) => `<button role="tab" aria-selected="${x === secili}" data-e="${e}" data-x="${x}">${P.goz(x === secili ? 'dolu' : 'bos')}${kac(y)}</button>`).join('')}</div>`;
    /* Tek seçim listesi (sheet içinde): [[x, ad, alt?]] */
    P.secenekler = (liste, secili, e, o = {}) => `<div class="grup" role="radiogroup">${liste.map(([x, ad, alt, ek]) => `<button class="satir ${x === secili ? 'secili' : ''}" role="${o.coklu ? 'checkbox' : 'radio'}" aria-checked="${o.coklu ? secili.includes(x) : x === secili}" data-e="${e}" data-x="${kac(x)}">${P.goz((o.coklu ? secili.includes(x) : x === secili) ? 'dolu' : 'bos')}<span class="orta"><span class="ad" style="display:block">${kac(ad)}</span>${alt ? `<span class="alt-yazi" style="display:block">${kac(alt)}</span>` : ''}</span>${ek || ''}</button>`).join('')}</div>`;
    P.serit = (ikon, metin, o = {}) => { const t = o.e ? 'button' : 'div'; return `<${t} class="serit ${o.tur || ''}" ${veri(o)}>${P.ikon(ikon)}<span class="orta">${kac(metin)}</span>${o.dugme ? `<u>${kac(o.dugme)}</u>` : ''}</${t}>`; };
    P.bos = (baslik, metin, dugme = '', gorsel = '') => `<div class="bos-durum">${gorsel}<h2>${kac(baslik)}</h2><p>${kac(metin)}</p>${dugme}</div>`;
    P.alan = (etiket, id, deger, o = {}) => `<label class="alan"><span>${kac(etiket)}</span>${o.cok ? `<textarea id="${id}" ${o.hata ? `aria-invalid="true" aria-describedby="${id}-hata"` : ''} class="girdi" rows="3" ${o.g ? `data-g="${o.g}"` : ''} placeholder="${kac(o.yer || '')}">${kac(deger)}</textarea>` : `<input id="${id}" class="girdi ${o.hata ? 'hatali' : ''}" type="${o.tur || 'text'}" ${o.hata ? `aria-invalid="true" aria-describedby="${id}-hata"` : ''} value="${kac(deger)}" autocomplete="off" ${o.kip ? `inputmode="${o.kip}"` : ''} ${o.enCok ? `maxlength="${o.enCok}"` : ''} ${o.g ? `data-g="${o.g}"` : ''} ${o.enter ? `data-enter="${o.enter}"` : ''} placeholder="${kac(o.yer || '')}">`}${o.hata ? `<div class="hata" id="${id}-hata" role="alert">${kac(o.hata)}</div>` : ''}</label>`;
    P.avatar = (ad, b = 48) => `<span class="avatar" style="width:${b}px;height:${b}px" aria-hidden="true">${kac((ad || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr'))}</span>`;

    /* ---------- Kutu: günün dört gözü ---------- */
    P.kutu = (gozler, { secili, e = 'goz-sec', kapanan = new Set() } = {}) => `<div class="kutu" role="group" aria-label="Günün ilaç kutusu">${gozler.map(g => {
        const haplar = g.dozlar.filter(d => d.durum !== 'alindi' && d.durum !== 'atlandi');
        const goster = (haplar.length ? haplar : g.dozlar).slice(0, 4);
        const b = goster.length > 2 ? 30 : goster.length === 2 ? 36 : 50;
        const alt = g.durum === 'yok' ? 'Boş' : g.durum === 'alindi' ? 'Alındı' : g.durum === 'kacti' ? 'Kaçtı' : g.durum === 'atlandi' ? 'Atlandı' : g.durum === 'ertelendi' ? 'Ertelendi' : g.durum === 'gecikti' ? 'Gecikti' : (g.dozlar.find(K.acikMi) || g.dozlar[0]).saat;
        return `<button class="kg ${g.durum} ${secili === g.id ? 'secili' : ''} ${kapanan.has(g.id) ? 'kapaniyor' : ''}" data-e="${e}" data-x="${g.id}" aria-pressed="${secili === g.id}" aria-label="${g.ad} ${alt}. ${g.toplam ? `${g.toplam} doz, ${K.DURUM[g.durum]}` : 'Planlı doz yok'}"><span class="yuva"><span class="haplar">${goster.map(d => P.hap(d.ilac, b)).join('')}</span>${g.alinan && g.alinan < g.toplam ? `<span class="kismi">${g.alinan}/${g.toplam}</span>` : ''}${g.durum === 'kacti' || g.durum === 'gecikti' ? '<span class="unlem">!</span>' : ''}<span class="kapak"><span class="m">${g.durum === 'atlandi' ? P.ikon('eksi') : P.ikon('tik', 26)}</span></span></span><span class="kad">${g.ad}</span><span class="kalt">${alt}</span></button>`;
    }).join('')}</div>`;

    /* Haftalık kutu: 7 gün x 4 göz. gunler: ['YYYY-MM-DD'] */
    const HK = { alindi: P.ikon('tik', 18), kacti: '!', atlandi: '–', gecikti: '!', kismi: '' };
    P.haftaKutu = (gunler, { secili, e = 'gun-sec' } = {}) => {
        const bugun = K.bugun();
        const g = gunler.map(t => ({ t, d: K.tarihten(t), goz: K.gozler(t) }));
        return `<div class="hafta-kutu"><span></span>${g.map(x => `<button class="hg ${x.t === secili ? 'secili' : ''}" data-e="${e}" data-x="${x.t}" aria-pressed="${x.t === secili}" aria-label="${K.GUNKISA[x.d.getDay()]} ${x.d.getDate()}, ${K.tarihYaz(x.t)}${x.t === bugun ? ', bugün' : ''}">${K.GUNKISA[x.d.getDay()]}<b>${x.d.getDate()}</b></button>`).join('')}${K.DILIMLER.map((dl, n) => `<span class="hd">${dl.ad}</span>${g.map(x => { const z = x.goz[n]; const kismi = z.alinan && z.alinan < z.toplam && !['kacti'].includes(z.durum); return `<button class="hk ${kismi ? 'kismi' : z.durum}" data-e="${e}" data-x="${x.t}" tabindex="-1" title="${K.tarihYaz(x.t)}, ${dl.ad}: ${z.toplam ? `${z.alinan}/${z.toplam} alındı` : 'doz yok'}" aria-label="${K.tarihYaz(x.t)}, ${dl.ad}: ${z.toplam ? K.DURUM[z.durum] : 'doz yok'}">${kismi ? `<span>${z.alinan}/${z.toplam}</span>` : HK[z.durum] || ''}</button>`; }).join('')}`).join('')}</div>`;
    };
    /* Ay: her gün 2x2 küçük kutu */
    P.miniKutu = tarih => `<span class="mini" aria-hidden="true">${K.gozler(tarih).map(z => `<i class="${z.alinan && z.alinan < z.toplam && z.durum !== 'kacti' ? 'kismi' : z.durum}"></i>`).join('')}</span>`;
    P.ayKutu = (yil, ay, secili, e = 'gun-sec') => {
        const ilk = new Date(yil, ay, 1, 12), say = new Date(yil, ay + 1, 0).getDate(), kay = (ilk.getDay() + 6) % 7, bugun = K.bugun();
        let h = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(x => `<span class="hb">${x}</span>`).join('') + '<span></span>'.repeat(kay);
        for (let g = 1; g <= say; g++) { const t = K.gunAnahtari(new Date(yil, ay, g, 12)); const z = K.gozler(t); const n = z.reduce((a, x) => a + x.toplam, 0), al = z.reduce((a, x) => a + x.alinan, 0); h += `<button class="ag ${t === secili ? 'secili' : ''} ${t > bugun ? 'gelecek' : ''}" data-e="${e}" data-x="${t}" aria-pressed="${t === secili}" aria-label="${K.tarihYaz(t)}${t === bugun ? ', bugün' : ''}: ${n ? (t > bugun ? `${n} doz planlı` : `${al}/${n} alındı`) : 'doz yok'}">${t === bugun ? `<b>${g}</b>` : g}${P.miniKutu(t)}</button>`; }
        return `<div class="ay-kutu">${h}</div>`;
    };

    /* ---------- Blister: stok ---------- */
    P.blister = (i, buyuk = false) => {
        if (!i.stokAcik) return '';
        const kati = ['tablet', 'oval', 'kapsul'].includes(i.form);
        const renk = i.renk === '#ffffff' ? '#f7fafb' : i.renk;
        if (!kati) return `<span class="sise" style="--hap:${renk}"><i style="width:${Math.min(100, Math.round((i.stok / Math.max(i.kutuAdet, i.stok, 1)) * 100))}%"></i></span>`;
        const n = buyuk ? Math.max(10, Math.ceil(Math.max(i.kutuAdet, i.stok) / 10) * 10) : 10;
        /* Küçük şerit kutunun ne kadarının dolu olduğunu gösterir; tam sayı altındaki yazıda */
        const dolu = buyuk || i.stok <= 5 ? Math.min(n, Math.ceil(i.stok)) : Math.min(n, Math.max(1, Math.round((i.stok / Math.max(i.kutuAdet, i.stok, 1)) * n)));
        return `<span class="blister ${buyuk ? 'buyuk' : ''}" style="--hap:${renk}" role="img" aria-label="${K.sayiYaz(i.stok)} ${K.BIRIM[i.form]} kaldı">${Array.from({ length: Math.min(n, 80) }, (_, x) => `<i class="${x < dolu ? '' : 'b'}"></i>`).join('')}</span>`;
    };
    P.stokYazi = i => { if (!i.stokAcik) return 'Stok takibi kapalı'; if (i.stok <= 0) return 'Stok bitti'; const g = K.stokGun(i), n = `${K.sayiYaz(i.stok)} ${K.BIRIM[i.form]} kaldı`; return i.aktif && g != null ? `${n}, ${g ? `${g} gün yeter` : 'bir günlük doza yetmez'}` : n; };

    /* ---------- Yatay çubuk: tek seri, değer yanında yazılı ---------- */
    P.cubuk = (ad, yuzde, sag, zayif) => `<div class="cubuk"><span style="font-weight:600">${kac(ad)}</span><span class="sayi ikincil-yazi">${kac(sag)}</span><span class="iz"><i class="${zayif ? 'zayif' : ''}" style="width:${yuzde}%"></i></span></div>`;

    /* ---------- Tekerlek saat seçici. K.sheet içinde kullanılır: P.teker('08:00'); değer K.tekerDeger ---------- */
    P.teker = saat => { K.tekerDeger = saat; const [h, m] = saat.split(':').map(Number); const kol = (n, adim, s, ad) => `<div class="kol" data-kol="${ad}" tabindex="0" role="spinbutton" aria-label="${ad === 's' ? 'Saat' : 'Dakika'}" aria-valuenow="${s}">${Array.from({ length: n / adim }, (_, i) => `<div data-e="teker" data-x="${ad}${i * adim}" class="${i * adim === s ? 's' : ''}">${K.iki(i * adim)}</div>`).join('')}</div>`; return `<div class="teker">${kol(24, 1, h, 's')}<b>:</b>${kol(60, 5, Math.round(m / 5) * 5 % 60, 'd')}</div>`; };
    /* Sheet açılınca çağır: tekerlekleri yerine kaydırır ve dinler */
    P.tekerBagla = kap => kap.querySelectorAll('.kol').forEach(kol => {
        const adim = kol.dataset.kol === 's' ? 1 : 5; const [h, m] = K.tekerDeger.split(':').map(Number);
        const git = v => { kol.scrollTop = (v / adim) * 60; };
        const oku = () => { const i = Math.max(0, Math.min(kol.children.length - 1, Math.round(kol.scrollTop / 60))); [...kol.children].forEach((c, n) => c.classList.toggle('s', n === i)); const v = i * adim; kol.setAttribute('aria-valuenow', v); const [a, b] = K.tekerDeger.split(':'); K.tekerDeger = kol.dataset.kol === 's' ? `${K.iki(v)}:${b}` : `${a}:${K.iki(v)}`; };
        git(kol.dataset.kol === 's' ? h : Math.round(m / 5) * 5 % 60); oku();
        kol.addEventListener('scroll', oku, { passive: true });
        kol.addEventListener('keydown', ev => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); kol.scrollTop += ev.key === 'ArrowDown' ? 60 : -60; } });
    });
    K.eylem('teker', (x, h) => { const kol = h.closest('.kol'); kol.scrollTo({ top: [...kol.children].indexOf(h) * 60, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    /* Saat sor: K.saatSor('Uyanma saati', '08:00').then(s => ...) ; vazgeçilirse null */
    K.saatSor = (baslik, saat, not = '') => new Promise(coz => {
        let sonuc = null;
        K._saatTamam = () => { sonuc = K.tekerDeger; K.sheetKapat(); };
        K.sheet({ baslik, icerik: `${not ? `<p>${kac(not)}</p>` : ''}${P.teker(saat)}`, acildi: (kap, ilk) => ilk && P.tekerBagla(kap), alt: `${P.dugme('Vazgeç', { tur: 'ikincil', e: 'sheet-kapat' })}${P.dugme('Tamam', { e: 'saat-tamam' })}`, kapandi: () => coz(sonuc) });
    });
    K.eylem('saat-tamam', () => K._saatTamam());

    /* ---------- Alt çubuk ve çerçeve ---------- */
    K.altCubuk = secili => {
        const kacan = K.dozlar(K.bugun()).filter(d => d.durum === 'kacti' || d.durum === 'gecikti').length;
        const s = (ad, etiket, ikon, rozet) => `<button ${secili === ad ? 'aria-current="page"' : ''} data-e="sekme" data-x="${ad}"><span class="sg">${P.ikon(ikon)}</span>${etiket}${rozet ? `<span class="rozet" aria-label="${rozet} doz gecikti ya da kaçtı">${rozet}</span>` : ''}</button>`;
        return `<nav class="alt-cubuk" aria-label="Ana gezinme">${s('bugun', 'Bugün', 'kutu', secili !== 'bugun' && kacan)}${s('ilaclar', 'İlaçlarım', 'hap')}<button class="ekle" data-e="git" data-x="ekle" aria-label="İlaç ekle"><span class="sg">${P.ikon('arti', 26)}</span>Ekle</button>${s('takvim', 'Takvim', 'takvim')}${s('ayarlar', 'Ayarlar', 'ayar')}</nav>`;
    };
})();
