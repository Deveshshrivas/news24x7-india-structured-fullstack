import { cache } from "react";

export const DEFAULT_SETTINGS = {
  siteName: "NEWS24x7 INDIA",
  tagline: "सच दिखाने की हिम्मत",
  description: "निष्पक्ष, निर्भीक और विश्वसनीय पत्रकारिता। भारत और दुनिया की हर महत्वपूर्ण खबर, हर पल आपके साथ।",
  contactEmail: "news@news24x7india.com",
  contactPhone: "",
  address: "हनुमान कॉलोनी, गोले का मंदिर\nग्वालियर, मध्य प्रदेश",
  socialFacebook: "https://facebook.com",
  socialYoutube: "https://youtube.com/c/news24x7india",
  socialInstagram: "https://instagram.com",
  socialX: "https://x.com",
  logoUrl: "",
  privacyPolicy: `NEWS24x7 INDIA (\"हम\", \"हमारा\", या \"वेबसाइट\") आपकी निजता का सम्मान करता है। यह गोपनीयता नीति बताती है कि जब आप https://news24x7india.com/ पर आते हैं तो हम आपकी जानकारी कैसे एकत्र, उपयोग और सुरक्षित करते हैं।

1. जानकारी जो हम एकत्र करते हैं
जब आप हमारी वेबसाइट पर आते हैं, तो हम स्वचालित रूप से कुछ जानकारी एकत्र कर सकते हैं, जैसे कि आपका IP पता, ब्राउज़र प्रकार, और डिवाइस की जानकारी। यदि आप हमसे संपर्क करते हैं, तो हम आपका नाम और ईमेल पता एकत्र कर सकते हैं।

2. कुकीज़ और वेब बीकन
हमारी वेबसाइट उपयोगकर्ता अनुभव को बेहतर बनाने के लिए \"कुकीज़\" का उपयोग करती है। हम Google AdSense जैसे तृतीय-पक्ष विज्ञापन भागीदारों का भी उपयोग करते हैं, जो विज्ञापनों को अनुकूलित करने के लिए कुकीज़ (DART कुकीज़ सहित) का उपयोग कर सकते हैं। आप अपने ब्राउज़र सेटिंग्स के माध्यम से कुकीज़ को अक्षम कर सकते हैं।

3. Google AdSense
हम अपनी वेबसाइट पर Google AdSense विज्ञापनों का उपयोग करते हैं। Google, एक तृतीय-पक्ष विक्रेता के रूप में, हमारी साइट पर विज्ञापन दिखाने के लिए कुकीज़ का उपयोग करता है। Google द्वारा DART कुकी का उपयोग उसे हमारे उपयोगकर्ताओं को इंटरनेट पर अन्य साइटों की उनकी यात्रा के आधार पर विज्ञापन दिखाने में सक्षम बनाता है। उपयोगकर्ता Google विज्ञापन और सामग्री नेटवर्क गोपनीयता नीति पर जाकर DART कुकी के उपयोग से ऑप्ट-आउट कर सकते हैं।

4. तृतीय-पक्ष लिंक
हमारी वेबसाइट पर अन्य वेबसाइटों के लिंक हो सकते हैं। हम उन बाहरी साइटों की गोपनीयता प्रथाओं या सामग्री के लिए ज़िम्मेदार नहीं हैं।

5. बच्चों की निजता
हमारी सेवाएं 13 वर्ष से कम उम्र के बच्चों के लिए निर्देशित नहीं हैं, और हम जानबूझकर बच्चों से व्यक्तिगत जानकारी एकत्र नहीं करते हैं।

6. नीति में बदलाव
हम समय-समय पर इस गोपनीयता नीति को अपडेट कर सकते हैं। कोई भी बदलाव इस पृष्ठ पर पोस्ट किया जाएगा।

संपर्क करें
यदि इस गोपनीयता नीति के बारे में आपके कोई प्रश्न हैं, तो कृपया हमारे 'संपर्क' पृष्ठ के माध्यम से हम तक पहुंचें।`,
  aboutUs: "NEWS24x7 INDIA एक स्वतंत्र हिंदी समाचार मंच है।"
};

export type SiteSettings = typeof DEFAULT_SETTINGS;

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const backend = (process.env.BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");
    const res = await fetch(`${backend}/settings`, { next: { revalidate: 60 } }); // Cache for 60 seconds
    if (res.ok) {
      const data = await res.json();
      return {
        ...DEFAULT_SETTINGS,
        ...data,
        contactEmail: data?.contactEmail?.trim() || DEFAULT_SETTINGS.contactEmail,
        address: data?.address?.trim() || DEFAULT_SETTINGS.address,
      };
    }
  } catch (error) {
    console.error("Failed to fetch settings, using defaults", error);
  }
  return DEFAULT_SETTINGS;
});
