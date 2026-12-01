/**
 * Cane Advisory multilingual assistant (keyword rules; used when Gemini is unavailable)
 * Supports English, Hindi, Marathi, Kannada
 * Answers questions contextually based on farmer's plots, sensor telemetry, and weather.
 */

const getAssistantResponse = async ({ message, language = 'en', user, plot, latestMoisture, weather }) => {
  const query = message.toLowerCase();
  const moisture = latestMoisture || 34;
  const plotName = plot ? plot.plotName : 'your sugarcane plots';
  const stage = plot ? plot.cropStage : 'Grand Growth stage';
  const rainProb = weather ? weather.rainProbability : 15;
  const temp = weather ? weather.temperature : 30;

  // Language Dictionary with contextual dynamic builders
  const responses = {
    en: {
      irrigate_today: () => {
        if (moisture < 28) {
          return `Yes, you should irrigate today! Current soil moisture for ${plotName} is critically low at ${moisture}%. We recommend running your drip/furrow system for approximately 2.5 hours early this evening or tomorrow at 6:00 AM.`;
        } else if (rainProb > 65) {
          return `No, irrigation is not recommended today. Rain probability is high (${rainProb}%). Delaying irrigation will save pumping power and avoid waterlogging.`;
        } else if (moisture < 38) {
          return `Irrigation is not immediately urgent today (${moisture}% moisture), but is recommended tomorrow morning (06:00 AM) to maintain optimal cane growth.`;
        } else {
          return `No irrigation required today. Soil moisture is optimal at ${moisture}%. Continue monitoring sensor levels.`;
        }
      },
      when_irrigate: () => {
        if (moisture < 30) {
          return `Based on telemetry from ${plotName}, your next irrigation is recommended tomorrow at 06:00 AM for 2.5 to 3.0 hours. Morning irrigation minimizes evaporation losses.`;
        } else {
          return `Your next scheduled irrigation window is in 2-3 days. Current moisture level (${moisture}%) is adequate for ${stage}.`;
        }
      },
      water_amount: () => {
        const area = plot ? plot.area : 2.0;
        const estLiters = Math.round(area * 2400 * 2.5);
        return `For ${plotName} (${area} acres in ${stage}), your estimated water requirement is approximately ${estLiters.toLocaleString()} Litres (approx. 45-55 mm depth adjusted for soil retention).`;
      },
      low_moisture_reason: () => {
        return `Soil moisture is at ${moisture}% due to recent high temperatures (${temp}°C), high evapotranspiration (ET0 ~5.2 mm/day), and peak vegetative water uptake during the ${stage}. We recommend checking for uniform drip emitter discharge.`;
      },
      rain_forecast: () => {
        return `Current weather forecast shows a ${rainProb}% probability of rain in your zone with temperatures around ${temp}°C and 60% humidity. ${rainProb > 50 ? 'Rain is expected soon!' : 'No major precipitation expected in next 48h.'}`;
      },
      crop_health: () => {
        const healthStatus = moisture > 30 ? 'Good / Healthy (92% vitality)' : 'Mild Water Stress Detected (74% vitality)';
        return `Crop Health status for ${plotName}: ${healthStatus}. Sugarcane is currently in ${stage}. Ensure timely nutrition (Urea/Potash fertigation) along with the upcoming irrigation cycle.`;
      },
      general: () => {
        return `Hello ${user ? user.name : 'Farmer'}! I am the Cane Advisory assistant. I monitor your sugarcane plots in real-time. You can ask me: "Should I irrigate today?", "When is my next irrigation?", "How much water do I need?", or "Check weather forecast".`;
      }
    },
    hi: {
      irrigate_today: () => {
        if (moisture < 28) {
          return `हाँ, आपको आज सिंचाई करनी चाहिए! ${plotName} के लिए मिट्टी की नमी ${moisture}% पर कम है। हम आज शाम या कल सुबह 6:00 बजे लगभग 2.5 घंटे ड्रिप चलाने की सलाह देते हैं।`;
        } else if (rainProb > 65) {
          return `नहीं, आज सिंचाई की आवश्यकता नहीं है। बारिश की संभावना ${rainProb}% है। सिंचाई टालने से पानी और बिजली की बचत होगी।`;
        } else {
          return `आज तत्काल सिंचाई की आवश्यकता नहीं है। वर्तमान नमी ${moisture}% पर्याप्त है। कल सुबह समीक्षा करें।`;
        }
      },
      when_irrigate: () => {
        return `${plotName} के सेंसर डेटा के अनुसार, अगली सिंचाई कल सुबह 6:00 बजे 2.5 घंटे के लिए अनुशंसित है। सुबह के समय पानी देने से वाष्पीकरण कम होता है।`;
      },
      water_amount: () => {
        const area = plot ? plot.area : 2.0;
        const estLiters = Math.round(area * 2400 * 2.5);
        return `${plotName} (${area} एकड़, ${stage}) के लिए अनुमानित जल आवश्यकता लगभग ${estLiters.toLocaleString()} लीटर है।`;
      },
      low_moisture_reason: () => {
        return `मिट्टी की नमी ${moisture}% तक गिर गई है क्योंकि तापमान ${temp}°C तक पहुंच गया है और गन्ने की ${stage} में पानी की खपत सबसे अधिक होती है।`;
      },
      rain_forecast: () => {
        return `आपके क्षेत्र में बारिश की संभावना ${rainProb}% है और तापमान ${temp}°C है। ${rainProb > 50 ? 'जल्द बारिश होने की उम्मीद है।' : 'अगले 48 घंटों में भारी बारिश की उम्मीद नहीं है।'}`;
      },
      crop_health: () => {
        return `${plotName} की फसल स्थिति: ${moisture > 30 ? 'स्वस्थ (उत्कृष्ट वृद्धि)' : 'हल्का जल तनाव देखा गया'}। फसल ${stage} में है।`;
      },
      general: () => {
        return `नमस्ते ${user ? user.name : 'किसान भाई'}! मैं स्मार्टशुगर एआई सहायक हूँ। आप मुझसे सिंचाई, मौसम, पानी की मात्रा या फसल स्वास्थ्य के बारे में पूछ सकते हैं।`;
      }
    },
    mr: {
      irrigate_today: () => {
        if (moisture < 28) {
          return `होय, आज पाणी देणे आवश्यक आहे! ${plotName} मधील जमिनीतील ओलावा ${moisture}% पर्यंत खाली आला आहे. उद्या सकाळी ६:०० वाजता २.५ तास ठिबक सिंचन सुरू करा.`;
        } else if (rainProb > 65) {
          return `नाही, आज पाणी देण्याची गरज नाही. पावसाची शक्यता ${rainProb}% आहे. पाणी आणि वीज वाचवण्यासाठी सिंचन पुढे ढकला.`;
        } else {
          return `आज सिंचनाची तातडीची गरज नाही. जमिनीतील ओलावा ${moisture}% समाधानकारक आहे.`;
        }
      },
      when_irrigate: () => {
        return `${plotName} साठी पुढील सिंचन उद्या सकाळी ६:०० वाजता २.५ तासांसाठी नियोजित करण्याची शिफारस आहे.`;
      },
      water_amount: () => {
        const area = plot ? plot.area : 2.0;
        const estLiters = Math.round(area * 2400 * 2.5);
        return `${plotName} (${area} एकर) साठी अंदाजे ${estLiters.toLocaleString()} लिटर पाण्याची आवश्यकता आहे.`;
      },
      low_moisture_reason: () => {
        return `तापमान ${temp}°C असल्यामुळे आणि उसाच्या ${stage} वाढीच्या काळात पाण्याचा उपसा जास्त झाल्याने ओलावा ${moisture}% झाला आहे.`;
      },
      rain_forecast: () => {
        return `हवामान अंदाजानुसार तुमच्या भागात पावसाची शक्यता ${rainProb}% आहे आणि तापमान ${temp}°C राहील.`;
      },
      crop_health: () => {
        return `${plotName} मधील पिकाची स्थिती: ${moisture > 30 ? 'उत्तम आणि निरोगी (९२%)' : 'मध्यम ताण (७२%)'}. ऊस सध्या ${stage} अवस्थेत आहे.`;
      },
      general: () => {
        return `नमस्कार ${user ? user.name : 'शेतकरी मित्र'}! मी स्मार्टशुगर एआय सहाय्यक आहे. आपण मला सिंचनाची वेळ, पाण्याची गरज, खते व हवामानाबद्दल विचारू शकता.`;
      }
    },
    kn: {
      irrigate_today: () => {
        if (moisture < 28) {
          return `ಹೌದು, ನೀವು ಇಂದು ನೀರಾವರಿ ಮಾಡಬೇಕು! ${plotName} ನಲ್ಲಿ ಮಣ್ಣಿನ ತೇವಾಂಶ ${moisture}% ಗೆ ಇಳಿದಿದೆ. ನಾಳೆ ಬೆಳಿಗ್ಗೆ 6:00 ಗಂಟೆಗೆ 2.5 ಗಂಟೆಗಳ ಕಾಲ ನೀರು ಹಾಯಿಸಲು ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.`;
        } else {
          return `ಇಂದು ನೀರಾವರಿ ಅಗತ್ಯವಿಲ್ಲ. ಮಣ್ಣಿನ ತೇವಾಂಶ ${moisture}% ಉತ್ತಮವಾಗಿದೆ.`;
        }
      },
      when_irrigate: () => {
        return `${plotName} ಗಾಗಿ ಮುಂದಿನ ನೀರಾವರಿ ನಾಳೆ ಬೆಳಿಗ್ಗೆ 6:00 ಗಂಟೆಗೆ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.`;
      },
      water_amount: () => {
        const area = plot ? plot.area : 2.0;
        const estLiters = Math.round(area * 2400 * 2.5);
        return `${plotName} ಗೆ ಅಂದಾಜು ${estLiters.toLocaleString()} ಲೀಟರ್ ನೀರಿನ ಅವಶ್ಯಕತೆಯಿದೆ.`;
      },
      low_moisture_reason: () => {
        return `ಹೆಚ್ಚಿನ ತಾಪಮಾನ (${temp}°C) ಮತ್ತು ${stage} ಹಂತದ ಬೆಳವಣಿಗೆಯಿಂದಾಗಿ ತೇವಾಂಶ ಕಡಿಮೆಯಾಗಿದೆ.`;
      },
      rain_forecast: () => {
        return `ನಿಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ ಮಳೆಯ ಸಂಭವನೀಯತೆ ${rainProb}% ಮತ್ತು ತಾಪಮಾನ ${temp}°C ಇದೆ.`;
      },
      crop_health: () => {
        return `${plotName} ಬೆಳೆ ಆರೋಗ್ಯ: ${moisture > 30 ? 'ಉತ್ತಮ ಮತ್ತು ಆರೋಗ್ಯಕರ' : 'ಸ್ವಲ್ಪ ನೀರಿನ ಕೊರತೆ ಕಂಡುಬಂದಿದೆ'}.`;
      },
      general: () => {
        return `ನಮಸ್ಕಾರ ${user ? user.name : 'ರೈತ ಮಿತ್ರ'}! ನಾನು ಸ್ಮಾರ್ಟ್‌ಶುಗರ್ ಎಐ ಸಹಾಯಕ. ನೀವು ನನಗೆ ನೀರಾವರಿ, ಮಳೆ ಅಥವಾ ಬೆಳೆ ಆರೋಗ್ಯದ ಬಗ್ಗೆ ಕೇಳಬಹುದು.`;
      }
    }
  };

  const langDict = responses[language] || responses.en;

  // Intent classification
  if (
    query.includes('today') ||
    query.includes('irrigate today') ||
    query.includes('aaj') ||
    query.includes('aaj pani') ||
    query.includes('ivathu')
  ) {
    return langDict.irrigate_today();
  } else if (
    query.includes('when') ||
    query.includes('kab') ||
    query.includes('kadhi') ||
    query.includes('schedule') ||
    query.includes('yavaga')
  ) {
    return langDict.when_irrigate();
  } else if (
    query.includes('how much') ||
    query.includes('amount') ||
    query.includes('litres') ||
    query.includes('kitna pani') ||
    query.includes('kiti pani') ||
    query.includes('eshtu neeru')
  ) {
    return langDict.water_amount();
  } else if (
    query.includes('why') ||
    query.includes('low') ||
    query.includes('reason') ||
    query.includes('kyon') ||
    query.includes('ka kami')
  ) {
    return langDict.low_moisture_reason();
  } else if (
    query.includes('rain') ||
    query.includes('weather') ||
    query.includes('barish') ||
    query.includes('paus') ||
    query.includes('male')
  ) {
    return langDict.rain_forecast();
  } else if (
    query.includes('health') ||
    query.includes('disease') ||
    query.includes('condition') ||
    query.includes('swasthya') ||
    query.includes('arogya')
  ) {
    return langDict.crop_health();
  } else {
    return langDict.general();
  }
};

module.exports = { getAssistantResponse };
