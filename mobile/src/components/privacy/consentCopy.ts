/**
 * Rıza metinleri — TASLAK. Hukukçu onayı bekliyor (`config/legal.ts` → CONSENT_TEXT_APPROVED).
 *
 * Kurallar:
 *  - Metin yalnız kodun GERÇEKTEN yaptığını söyler. Kanıt: docs/legal/GIZLILIK_METNI_KOD_KANITI.md
 *  - Anlam değişirse `CONSENT_TEXT_VERSION` artırılır; eski rıza geçersiz olur.
 *  - Reddetmenin sonucu, kabul etmenin faydası kadar açık yazılır.
 */
import type { ConsentKind } from '../../domain/consent';

export interface ConsentCopy {
  title: string;
  intro: string;
  sections: { heading: string; body: string }[];
}

type Lang = 'tr' | 'en';

const COPY: Record<ConsentKind, Record<Lang, ConsentCopy>> = {
  ai: {
    tr: {
      title: 'Yapay zekâ özelliklerine izin veriyor musunuz?',
      intro:
        'Bu özellikler bilgilerinizi telefonunuzdan dışarı gönderir. Açık rızanız olmadan çalışmaz.',
      sections: [
        {
          heading: 'Ne gönderilir?',
          body: 'Fotoğraf okumada çektiğiniz ya da seçtiğiniz fotoğraf; etkileşim analizinde kullandığınız ilaçların adı, dozu, kullanım talimatı ve günlük doz sayısı; ilaç bilgisi sorgusunda ilacın adı ve dozu. Fotoğrafta adınız, kimlik numaranız ya da hekim bilgisi görünüyorsa onlar da gider; bunları kadraja almayın.',
        },
        {
          heading: 'Nereye gider?',
          body: 'Sunucumuz üzerinden, yurt dışındaki yuanyuaicloud.cn adlı aracı yapay zekâ hizmetine. Aracı, isteği başka bir şirketin modeline iletir. Verinizi ne kadar sakladığını ve model eğitiminde kullanıp kullanmadığını doğrulayamadık.',
        },
        {
          heading: 'İzin vermezseniz',
          body: 'İlacı elle ya da barkodla ekleyebilirsiniz. Alarmlar ve doz takibi aynen çalışır.',
        },
        {
          heading: 'Fikrinizi değiştirirseniz',
          body: 'İzninizi Ayarlar → Gizlilik bölümünden istediğiniz an geri alabilirsiniz.',
        },
      ],
    },
    en: {
      title: 'Do you allow the AI features?',
      intro:
        'These features send your information off your phone. They do not work without your explicit consent.',
      sections: [
        {
          heading: 'What is sent?',
          body: 'For photo reading, the photo you take or choose; for interaction analysis, the name, dose, instructions and daily dose count of the medicines you use; for medicine information, the medicine name and dose. If the photo shows your name, ID number or doctor, that is sent too, so keep them out of the frame.',
        },
        {
          heading: 'Where does it go?',
          body: 'Through our server, to yuanyuaicloud.cn, an intermediary AI service outside Turkey. It passes the request on to another company’s model. We could not verify how long it keeps your data or whether it is used to train models.',
        },
        {
          heading: 'If you do not allow it',
          body: 'You can add medicines by hand or by barcode. Alarms and dose tracking work the same.',
        },
        {
          heading: 'If you change your mind',
          body: 'You can withdraw your consent at any time in Settings → Privacy.',
        },
      ],
    },
  },
  cloudSync: {
    tr: {
      title: 'Verileriniz hesabınıza kopyalansın mı?',
      intro:
        'İlaç ve doz bilgileri sağlık verisidir. Açık rızanız olmadan buluta kopyalanmaz ve bakıcınıza gönderilmez.',
      sections: [
        {
          heading: 'Ne kopyalanır?',
          body: 'İlaçlarınız, stok miktarı, hatırlatma saatleriniz, doz kayıtlarınız (atlama nedeni ve notlar dahil) ve uygulama ayarlarınız. Bağladığınız bir bakıcı varsa ona verdiğiniz izne göre ilaç ve dozlarınızı görür, doz bildirimi alır.',
        },
        {
          heading: 'Nereye gider?',
          body: 'Google Firebase sunucularına. Bu, verinizin yurt dışına aktarılması demektir.',
        },
        {
          heading: 'İzin vermezseniz',
          body: 'Alarmlar ve doz takibi aynen çalışır. Ancak bakıcınız dozlarınızı göremez ve bildirim almaz. Telefonunuz kaybolursa ya da hesaptan çıkarsanız ilaçlarınız geri gelmez. Acil yardım (SOS) düğmesine basarsanız çağrınız yine bakıcınıza gider: adınız, telefon numaranız, yardım notu ve saat.',
        },
        {
          heading: 'Fikrinizi değiştirirseniz',
          body: 'İzninizi Ayarlar → Gizlilik bölümünden istediğiniz an geri alabilirsiniz.',
        },
      ],
    },
    en: {
      title: 'Copy your data to your account?',
      intro:
        'Medicine and dose information is health data. Without your explicit consent it is not copied to the cloud or sent to your caregiver.',
      sections: [
        {
          heading: 'What is copied?',
          body: 'Your medicines, stock, reminder times, dose records (including skip reasons and notes) and app settings. If you have linked a caregiver, they see your medicines and doses and get dose notifications, within the permissions you gave them.',
        },
        {
          heading: 'Where does it go?',
          body: 'To Google Firebase servers. This means your data is transferred abroad.',
        },
        {
          heading: 'If you do not allow it',
          body: 'Alarms and dose tracking work the same. But your caregiver cannot see your doses and gets no notifications. If you lose your phone or sign out, your medicines do not come back. If you press the emergency (SOS) button, your call still reaches your caregiver: your name, phone number, a note and the time.',
        },
        {
          heading: 'If you change your mind',
          body: 'You can withdraw your consent at any time in Settings → Privacy.',
        },
      ],
    },
  },
};

export function getConsentCopy(kind: ConsentKind, language: string): ConsentCopy {
  return COPY[kind][language === 'tr' ? 'tr' : 'en'];
}

export interface CloudCopyQuestion {
  title: string;
  message: string;
  accept: string;
  reject: string;
  failed: string;
}

/**
 * Eşitleme kapanınca sorulan "buluttaki eski kopya da silinsin mi?" metni.
 * Telefonda ilaç yoksa (yeni telefon) bulut TEK kopyadır; o zaman kaybın tamamı söylenir.
 */
export function getCloudCopyQuestion(
  language: string,
  hasLocalMedicines: boolean
): CloudCopyQuestion {
  if (language === 'tr') {
    return {
      title: 'Buluttaki eski kopya da silinsin mi?',
      message: hasLocalMedicines
        ? 'Silerseniz bakıcınız ilaç ve doz listenizi artık göremez; daha önce aldığı bildirimler onda kalır. Bu telefondaki kayıtlarınız, alarmlarınız ve hesabınız etkilenmez.\n\nSilinen kopya geri getirilemez.'
        : 'Bu telefonda ilaç kaydınız yok. Silerseniz buluttaki ilaç ve doz kayıtlarınız tamamen kaybolur ve geri getirilemez. Hesabınız kalır.',
      accept: 'Kopyayı sil',
      reject: 'Kalsın',
      failed: 'Kopya silinemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.',
    };
  }
  return {
    title: 'Delete the old cloud copy too?',
    message: hasLocalMedicines
      ? 'If you delete it, your caregiver can no longer see your medicine and dose list; notifications they already received stay with them. The records on this phone, your alarms and your account are not affected.\n\nThe deleted copy cannot be restored.'
      : 'There are no medicines on this phone. If you delete the cloud copy, your medicine and dose records are lost completely and cannot be restored. Your account stays.',
    accept: 'Delete the copy',
    reject: 'Keep it',
    failed: 'The copy could not be deleted. Check your internet connection and try again.',
  };
}
