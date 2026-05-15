import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI("AIzaSyCy5NuUAKh--4sSnIbDTaFSDjQMYqPn79E");

export default function App() {
  const [screen, setScreen] = useState('splash');
  const [userProfile, setUserProfile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [speechText, setSpeechText] = useState("");
  const [locationName, setLocationName] = useState("بانتظار الرادار...");
  const [isSOS, setIsSOS] = useState(false);

  // --- دالة النطق (Speech Engine) ---
  const speak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // إلغاء أي نطق سابق عشان ما تتداخل الأصوات
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ar-SA';
      utter.rate = 0.9;
      window.speechSynthesis.speak(utter);
    }
  };

  // --- التوجيه الصوتي الذكي (أضفنا نطق البداية هنا) ---
  useEffect(() => {
    // نطق ترحيبي عند دخول شاشة onboarding لأن المستخدم ضغط "ابدأ"
    if (screen === 'onboarding') {
      speak("شاشة تخصيص الحالة. فضلاً اختر نوع المساعدة التي تحتاجها: بصرية، أو سمعية، أو نطقية.");
    }
    if (userProfile === 'vision') {
      if (screen === 'home') speak("أنت في القائمة الرئيسية. اختر المعلم الذكي أو الرادار الملاحي.");
      if (screen === 'reader') speak("فتحت المعلم الذكي. ارفع الملف الصادر وسأقوم بقراءته لك.");
      if (screen === 'navigation') speak("فتحت الرادار الملاحي. اضغط في منتصف الشاشة لرصد موقعك الحالي.");
    }
  }, [screen, userProfile]);

  const selectProfile = (type) => {
    setUserProfile(type);
    let msg = "";
    if (type === 'vision') msg = "تم تفعيل وضع المساعدة البصرية. سأكون عيناً لك وأقرأ كل ما يظهر على الشاشة.";
    else if (type === 'speech') msg = "تم تفعيل لوحة التواصل الذكية. سأكون صوتاً لك.";
    else msg = "تم التفعيل بنجاح. أهلاً بك في نظام خالد.";
    speak(msg);
    setScreen('home');
  };

  const triggerSOS = () => {
    setIsSOS(true);
    speak("نداء استغاثة عاجل. طالب يحتاج للمساعدة فوراً في " + locationName);
    setTimeout(() => setIsSOS(false), 5000);
  };

  // --- 1. شاشة الدخول (Splash) ---
  if (screen === 'splash') return (
    <div style={containerStyle}>
      <div style={{ animation: 'fadeIn 1s' }}>
        <h1 style={{ fontSize: '60px', margin: 0 }}>🎓 خالد الذكي</h1>
        <p style={{ fontSize: '20px', opacity: 0.8 }}>نظام الوصول الشامل - جامعة KKU</p>
        <button style={goldBtnStyle} onClick={() => setScreen('onboarding')}>ابدأ التجربة</button>
      </div>
      <style>{`@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
    </div>
  );

  // --- 2. شاشة التخصيص ---
  if (screen === 'onboarding') return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h2 style={{ color: '#064E3B' }}>كيف نساعدك؟</h2>
        <button style={btnStyle} onClick={() => selectProfile('vision')}>👁️ مساعدة بصرية (صوت)</button>
        <button style={btnStyle} onClick={() => selectProfile('hearing')}>👂 مساعدة سمعية (بصري)</button>
        <button style={btnStyle} onClick={() => selectProfile('speech')}>🗣️ تحديات النطق (تواصل)</button>
      </div>
    </div>
  );

  // --- 3. القائمة الرئيسية ---
  if (screen === 'home') return (
    <div style={{ ...containerStyle, background: isSOS ? '#ef4444' : (userProfile === 'vision' ? '#000' : '#064E3B') }}>
      <div style={cardStyle}>
        <h2 style={{ color: '#064E3B', marginBottom: '20px' }}>لوحة التحكم</h2>
        {userProfile === 'speech' ? (
          <button style={{ ...btnStyle, background: '#F59E0B' }} onClick={() => setScreen('communicator')}>🗣️ لوحة التواصل</button>
        ) : (
          <button style={btnStyle} onClick={() => setScreen('reader')}>📄 المعلم الذكي (AI)</button>
        )}
        <button style={btnStyle} onClick={() => setScreen('navigation')}>📍 الرادار الملاحي</button>
        <button style={sosBtnStyle} onClick={triggerSOS}>🆘 نداء استغاثة SOS</button>
        <button style={{ color: '#999', border: 'none', background: 'none', marginTop: '15px', cursor: 'pointer' }} onClick={() => setScreen('splash')}>خروج</button>
      </div>
    </div>
  );

  // --- 4. شاشة المعلم الذكي ---
  if (screen === 'reader') return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h3 style={{ color: '#064E3B' }}>المعلم الذكي</h3>
        <input type="file" onChange={(e) => {
          const reader = new FileReader();
          reader.readAsText(e.target.files[0], "UTF-8");
          reader.onload = (ev) => { setFileContent(ev.target.result); speak("تم استلام الملف بنجاح"); };
        }} />
        <button style={{ ...btnStyle, background: '#F59E0B', marginTop: '15px' }} onClick={async () => {
          setLoading(true);
          speak("جاري تحليل المحتوى، انتظر لحظة");
          try {
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await model.generateContent(`لخص باختصار: ${fileContent.substring(0, 1000)}`);
            const text = result.response.text();
            setAiResponse(text);
            speak("اكتمل التحليل. إليك الخلاصة: " + text);
          } catch (e) { setAiResponse("خطأ في الاتصال."); }
          setLoading(false);
        }}>{loading ? "⏳ جاري التحليل..." : "بدء الشرح الذكي"}</button>
        {aiResponse && <div style={responseBoxStyle}>{aiResponse}</div>}
        <button style={{ ...btnStyle, background: '#666', marginTop: '10px' }} onClick={() => setScreen('home')}>رجوع</button>
      </div>
    </div>
  );

  // --- 5. شاشة الملاحة ---
  if (screen === 'navigation') return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h3 style={{ color: '#064E3B' }}>الرادار الملاحي</h3>
        <div style={infoBoxStyle}>{locationName}</div>
        <button style={goldBtnStyle} onClick={() => {
          setLocationName("المكتبة المركزية - جامعة KKU");
          speak("تم تحديد الموقع. أنت الآن في المكتبة المركزية. المصعد يقع خلفك تماماً.");
        }}>📍 رصد الموقع</button>
        <button style={{ ...btnStyle, background: '#666', marginTop: '15px' }} onClick={() => setScreen('home')}>رجوع</button>
      </div>
    </div>
  );

  // --- 6. لوحة التواصل ---
  if (screen === 'communicator') return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h3 style={{ color: '#064E3B' }}>لوحة التواصل</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '15px' }}>
          <button style={quickBtnStyle} onClick={() => speak("أحتاج للمساعدة من فضلك")}>🆘 مساعدة</button>
          <button style={quickBtnStyle} onClick={() => speak("شكراً جزيلاً لكم")}>🙏 شكراً</button>
        </div>
        <textarea style={textAreaStyle} placeholder="اكتب هنا..." onChange={(e) => setSpeechText(e.target.value)} />
        <button style={btnStyle} onClick={() => speak(speechText)}>🔊 انطق الآن</button>
        <button style={{ ...btnStyle, background: '#666' }} onClick={() => setScreen('home')}>رجوع</button>
      </div>
    </div>
  );

  return null;
}

// التنسيقات
const containerStyle = { background: '#064E3B', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', direction: 'rtl', fontFamily: 'Arial', color: 'white', transition: '0.5s' };
const cardStyle = { background: 'white', padding: '30px', borderRadius: '40px', width: '380px', textAlign: 'center', color: '#333', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' };
const btnStyle = { background: '#064E3B', color: 'white', border: 'none', padding: '15px', borderRadius: '15px', width: '100%', marginBottom: '10px', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px' };
const goldBtnStyle = { background: '#F59E0B', color: 'white', border: 'none', padding: '15px 50px', borderRadius: '50px', fontSize: '20px', fontWeight: 'bold', cursor: 'pointer', marginTop: '20px' };
const sosBtnStyle = { background: '#ef4444', color: 'white', border: 'none', padding: '15px', borderRadius: '15px', width: '100%', fontWeight: 'bold', cursor: 'pointer', marginTop: '10px' };
const infoBoxStyle = { background: '#f8fafc', padding: '20px', borderRadius: '20px', margin: '20px 0', borderRight: '6px solid #F59E0B', fontWeight: 'bold' };
const responseBoxStyle = { background: '#f1f5f9', padding: '15px', borderRadius: '15px', marginTop: '10px', textAlign: 'right', fontSize: '13px', maxHeight: '120px', overflowY: 'auto' };
const textAreaStyle = { width: '100%', height: '80px', borderRadius: '12px', padding: '10px', border: '1px solid #ddd', marginBottom: '10px', outline: 'none' };
const quickBtnStyle = { background: '#f8fafc', border: '2px solid #064E3B', padding: '12px', borderRadius: '12px', fontSize: '14px', cursor: 'pointer', fontWeight: 'bold', color: '#064E3B' };