import { formatIndianDate, formatINR } from '@/lib/format/indian';
import type {
  ClearanceRecommendation,
  NotificationItem,
  PriorityLevel,
  RestockRecommendation,
  SmartBundleRecommendation,
  SupportedLanguage,
  TriageReport,
} from '@/lib/types/domain';

export function localizePriority(priority: PriorityLevel, lang: SupportedLanguage): string {
  if (lang === 'hi') {
    const map: Record<PriorityLevel, string> = {
      critical: 'अति आवश्यक',
      high: 'उच्च',
      medium: 'मध्यम',
      low: 'सामान्य',
    };
    return map[priority];
  }
  if (lang === 'mr') {
    const map: Record<PriorityLevel, string> = {
      critical: 'अत्यंत तातडीचे',
      high: 'उच्च',
      medium: 'मध्यम',
      low: 'सामान्य',
    };
    return map[priority];
  }
  return priority;
}

export function localizeSeverity(
  severity: NotificationItem['severity'],
  lang: SupportedLanguage
): string {
  if (lang === 'hi') {
    const map: Record<NotificationItem['severity'], string> = {
      critical: 'गंभीर',
      warning: 'चेतावनी',
      info: 'सूचना',
      success: 'सफल',
    };
    return map[severity];
  }
  if (lang === 'mr') {
    const map: Record<NotificationItem['severity'], string> = {
      critical: 'तातडीचे',
      warning: 'इशारा',
      info: 'माहिती',
      success: 'यशस्वी',
    };
    return map[severity];
  }
  return severity;
}

export function formatPlaybookSummary(triage: TriageReport, lang: SupportedLanguage): string {
  if (lang === 'en') return triage.aiSummary;

  const clearanceCount = triage.urgentClearance.length;
  const recoverySum = triage.urgentClearance.reduce((acc, c) => acc + c.estimatedRecoveryValue, 0);
  const restockCount = triage.restockAlerts.length;
  const bundleCount = triage.smartBundling.length;

  if (clearanceCount === 0 && restockCount === 0 && bundleCount === 0) {
    return lang === 'hi'
      ? 'इन्वेंटरी की स्थिति संतुलित है — अभी कोई तत्काल एक्सपायरी या स्टॉक खत्म होने का जोखिम नहीं है।'
      : 'स्टॉक स्थिती संतुलित आहे — सध्या कोणतीही तात्काळ एक्सपायरी किंवा माल संपण्याची जोखीम नाही.';
  }

  const parts: string[] = [];
  if (lang === 'hi') {
    if (clearanceCount > 0) {
      parts.push(
        `${clearanceCount} प्रोडक्ट पर क्लीयरेंस ध्यान की ज़रूरत है; सही छूट से ~${formatINR(recoverySum, true)} की वसूली हो सकती है।`
      );
    }
    if (restockCount > 0) {
      parts.push(`${restockCount} आइटम न्यूनतम स्टॉक से कम हैं और सप्लायर ऑर्डर की आवश्यकता है।`);
    }
    if (bundleCount > 0) {
      parts.push(`धीमे स्टॉक को तेज़ प्रोडक्ट्स के साथ बेचने के लिए ${bundleCount} स्मार्ट बंडल तैयार हैं।`);
    }
  } else {
    if (clearanceCount > 0) {
      parts.push(
        `${clearanceCount} वस्तूंवर तातडीने क्लिअरन्स आवश्यक आहे; योग्य सवलतीतून ~${formatINR(recoverySum, true)} परत मिळू शकतात.`
      );
    }
    if (restockCount > 0) {
      parts.push(`${restockCount} वस्तू किमान मर्यादेपेक्षा कमी आहेत आणि पुरवठादार ऑर्डरची आवश्यकता आहे.`);
    }
    if (bundleCount > 0) {
      parts.push(`जादा किंवा मंद स्टॉक विकण्यासाठी ${bundleCount} स्मार्ट कॉम्बो बंडल्स तयार आहेत.`);
    }
  }
  return parts.join(' ');
}

export function localizeClearanceReasons(
  c: ClearanceRecommendation,
  lang: SupportedLanguage
): string[] {
  if (lang === 'en') return c.reasons;

  const days = c.daysUntilExpiry;
  const formattedDate = formatIndianDate(c.expiryDate);
  const out: string[] = [];

  for (const reason of c.reasons) {
    if (reason.startsWith('Expired ') && days !== null && days < 0) {
      out.push(
        lang === 'hi'
          ? `${Math.abs(days)} दिन पहले एक्सपायर (${formattedDate})। तुरंत शेल्फ से हटाएँ।`
          : `${Math.abs(days)} दिवसांपूर्वी एक्सपायर (${formattedDate}). तात्काळ शेल्फवरून काढा.`
      );
    } else if (reason.startsWith('Expires today')) {
      out.push(
        lang === 'hi'
          ? 'आज ही एक्सपायर हो रहा है — तुरंत क्लीयरेंस आवश्यक है।'
          : 'आजच एक्सपायर होत आहे — तात्काळ क्लिअरन्स आवश्यक.'
      );
    } else if (reason.startsWith('Expires in ') && days !== null) {
      out.push(
        lang === 'hi'
          ? `${days} दिन में एक्सपायर (${formattedDate})।`
          : `${days} दिवसांत एक्सपायर (${formattedDate}).`
      );
    } else if (reason.startsWith('Approaching expiry') && days !== null) {
      out.push(
        lang === 'hi'
          ? `${days} दिनों में एक्सपायरी नज़दीक (${formattedDate})।`
          : `${days} दिवसांत एक्सपायरी जवळ (${formattedDate}).`
      );
    } else if (reason.startsWith('Short shelf window') && days !== null) {
      out.push(
        lang === 'hi'
          ? `कम शेल्फ अवधि (${days} दिन शेष)।`
          : `कमी शेल्फ कालावधी (${days} दिवस शिल्लक).`
      );
    } else if (reason.startsWith('Excess stock:')) {
      out.push(
        lang === 'hi'
          ? `अतिरिक्त स्टॉक: ${c.quantity} यूनिट उपलब्ध (सामान्य सीमा से अधिक)।`
          : `जादा स्टॉक: ${c.quantity} नग उपलब्ध (सामान्य मर्यादेपेक्षा जास्त).`
      );
    } else if (reason.startsWith('Slow sell-through')) {
      out.push(
        lang === 'hi'
          ? `धीमी बिक्री गति — ${c.quantity} यूनिट निकालने हेतु ऑफर उपयोगी।`
          : `मंद विक्री वेग — ${c.quantity} नग खपवण्यासाठी ऑफर उपयुक्त.`
      );
    } else {
      out.push(reason);
    }
  }
  return out.length > 0 ? out : c.reasons;
}

export function localizeClearanceAction(
  c: ClearanceRecommendation,
  lang: SupportedLanguage
): string {
  if (lang === 'en') return c.recommendedAction;
  const act = c.recommendedAction;

  if (act.startsWith('Quarantine / remove expired')) {
    return lang === 'hi'
      ? 'एक्सपायर स्टॉक को काउंटर से तुरंत अलग करें और राइट-ऑफ दर्ज करें।'
      : 'एक्सपायर झालेला माल काउंटरवरून त्वरित बाजूला काढा आणि नोंद करा.';
  }
  if (act.includes('flash WhatsApp clearance')) {
    return lang === 'hi'
      ? `आज ही ${c.suggestedDiscountPercent}% फ्लैश WhatsApp क्लीयरेंस चलाएं और काउंटर के आगे रखें।`
      : `आजच ${c.suggestedDiscountPercent}% फ्लॅश WhatsApp क्लिअरन्स चालवा आणि माल समोर ठेवा.`;
  }
  if (act.includes('neighborhood offer or bundle deal')) {
    return lang === 'hi'
      ? `इस सप्ताह ग्राहकों को ${c.suggestedDiscountPercent}% स्थानीय ऑफर या बंडल डील दें।`
      : `या आठवड्यात ग्राहकांसाठी ${c.suggestedDiscountPercent}% स्थानिक ऑफर किंवा बंडल डील द्या.`;
  }
  return act;
}

export function localizeRestockExplanation(
  r: RestockRecommendation,
  lang: SupportedLanguage
): string {
  if (lang === 'en') return r.explanation;
  if (r.currentQuantity === 0) {
    return lang === 'hi'
      ? `स्टॉक समाप्त (0 यूनिट)। न्यूनतम सुरक्षित सीमा ${r.minThreshold} यूनिट है।`
      : `स्टॉक संपला आहे (0 नग). किमान सुरक्षित मर्यादा ${r.minThreshold} नग आहे.`;
  }
  return lang === 'hi'
    ? `केवल ${r.currentQuantity} यूनिट शेष — आपकी न्यूनतम सीमा ${r.minThreshold} से कम।`
    : `फक्त ${r.currentQuantity} नग शिल्लक — तुमच्या किमान ${r.minThreshold} मर्यादेपेक्षा कमी.`;
}

export function localizeBundleCopy(
  b: SmartBundleRecommendation,
  lang: SupportedLanguage
): { reason: string; potentialBenefit: string } {
  if (lang === 'en') return { reason: b.reason, potentialBenefit: b.potentialBenefit };

  const savings = formatINR(Math.max(0, b.originalTotal - b.suggestedBundlePrice));
  const first = b.itemNames[0] || '';
  const second = b.itemNames[1] || '';

  if (lang === 'hi') {
    return {
      reason: `"${first}" और तेज़ बिकने वाले "${second}" का कॉम्बो बनाकर शेल्फ बिक्री तेज़ करें।`,
      potentialBenefit: `ग्राहक को ${savings} की बचत और स्टॉक क्लीयरेंस।`,
    };
  }
  return {
    reason: `"${first}" आणि वेगाने विकल्या जाणाऱ्या "${second}" चा कॉम्बो बनवून विक्री वाढवा.`,
    potentialBenefit: `ग्राहकाला ${savings} ची बचत आणि स्टॉक क्लिअरन्स.`,
  };
}

export function localizeChartBucket(label: string, lang: SupportedLanguage): string {
  if (lang === 'en') return label;
  const hiMap: Record<string, string> = {
    Expired: 'एक्सपायर',
    '0–3 Days': '0–3 दिन',
    '4–7 Days': '4–7 दिन',
    '8–30 Days': '8–30 दिन',
    '30+ Days / Restock': '30+ दिन / रीस्टॉक',
  };
  const mrMap: Record<string, string> = {
    Expired: 'एक्सपायर',
    '0–3 Days': '0–3 दिवस',
    '4–7 Days': '4–7 दिवस',
    '8–30 Days': '8–30 दिवस',
    '30+ Days / Restock': '30+ दिवस / रीस्टॉक',
  };
  return lang === 'hi' ? hiMap[label] ?? label : mrMap[label] ?? label;
}

export function localizeStockHealthLabel(status: string, lang: SupportedLanguage): string {
  if (lang === 'en') return status;
  const hiMap: Record<string, string> = {
    'Healthy Stock': 'स्वस्थ स्टॉक',
    'Near Expiry': 'जल्द एक्सपायरी',
    'Low Stock': 'कम स्टॉक',
    Overstocked: 'अतिरिक्त स्टॉक',
    Expired: 'एक्सपायर',
  };
  const mrMap: Record<string, string> = {
    'Healthy Stock': 'योग्य स्टॉक',
    'Near Expiry': 'लवकर एक्सपायरी',
    'Low Stock': 'कमी स्टॉक',
    Overstocked: 'जास्त स्टॉक',
    Expired: 'एक्सपायर',
  };
  return lang === 'hi' ? hiMap[status] ?? status : mrMap[status] ?? status;
}

export function localizeActivitySummary(summary: string, lang: SupportedLanguage): string {
  if (lang === 'en') return summary;
  if (summary.includes('Loaded Sample Kirana Store')) {
    return lang === 'hi'
      ? 'सैंपल किराना स्टोर इन्वेंटरी और डेली ट्रायएज लोड किया गया।'
      : 'नमुना किराणा दुकान इन्व्हेंटरी आणि दैनिक तपासणी लोड केली.';
  }
  if (summary.startsWith('Added ')) {
    const item = summary.replace(/^Added\s+/, '');
    return lang === 'hi' ? `नया स्टॉक जोड़ा गया: ${item}` : `नवीन स्टॉक जोडला: ${item}`;
  }
  if (summary.startsWith('Updated ')) {
    const item = summary.replace(/^Updated\s+/, '');
    return lang === 'hi' ? `स्टॉक अपडेट किया गया: ${item}` : `स्टॉक अद्यतनित केला: ${item}`;
  }
  if (summary.startsWith('Removed ')) {
    const item = summary.replace(/^Removed\s+/, '');
    return lang === 'hi' ? `स्टॉक हटाया गया: ${item}` : `स्टॉक काढला: ${item}`;
  }
  const soldMatch = summary.match(/^Sold (\d+) unit\(s\) of "([^"]+)" \((\d+) left/);
  if (soldMatch) {
    const [, amt, name, left] = soldMatch;
    const hitLow = summary.includes('Low Stock triggered');
    if (lang === 'hi') {
      return `बिक्री दर्ज: "${name}" की ${amt} यूनिट (${left} शेष${hitLow ? ' • कम स्टॉक अलर्ट' : ''})`;
    }
    return `विक्री नोंदवली: "${name}" चे ${amt} नग (${left} शिल्लक${hitLow ? ' • कमी स्टॉक अलर्ट' : ''})`;
  }
  const restockMatch = summary.match(/^Restocked \+(\d+) unit\(s\) of "([^"]+)" \((\d+) in stock\)/);
  if (restockMatch) {
    const [, amt, name, total] = restockMatch;
    return lang === 'hi'
      ? `रीस्टॉक: "${name}" में +${amt} यूनिट जोड़े गए (कुल ${total})`
      : `रीस्टॉक: "${name}" मध्ये +${amt} नग जोडले (एकूण ${total})`;
  }
  return summary;
}

export function localizeNotification(
  alert: NotificationItem,
  lang: SupportedLanguage
): { title: string; message: string } {
  if (lang === 'en') return { title: alert.title, message: alert.message };

  if (alert.id === 'alert-clearance' || alert.title.includes('Expiring & Overstock')) {
    const countMatch = alert.message.match(/\d+/);
    const cnt = countMatch ? countMatch[0] : '';
    return {
      title: lang === 'hi' ? 'एक्सपायरिंग व अतिरिक्त स्टॉक' : 'एक्सपायरिंग व जादा स्टॉक',
      message:
        lang === 'hi'
          ? `${cnt} प्रोडक्ट क्लीयरेंस या जल्द प्रमोशन के लिए तैयार हैं।`
          : `${cnt} उत्पादने तात्काळ क्लिअरन्स किंवा ऑफरसाठी तयार आहेत.`,
    };
  }
  if (alert.id === 'alert-restock' || alert.title.includes('Low Stock')) {
    const countMatch = alert.message.match(/\d+/);
    const cnt = countMatch ? countMatch[0] : '';
    return {
      title: lang === 'hi' ? 'कम स्टॉक अलर्ट' : 'कमी स्टॉक अलर्ट',
      message:
        lang === 'hi'
          ? `${cnt} प्रोडक्ट न्यूनतम सीमा से कम हैं — सप्लायर ऑर्डर देखें।`
          : `${cnt} उत्पादने किमान मर्यादेपेक्षा कमी आहेत — रीस्टॉक तपासा.`,
    };
  }
  return { title: alert.title, message: alert.message };
}
