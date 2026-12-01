import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  User,
  Send,
  Trash2,
  Globe2,
  Sparkles,
  Layers,
  HelpCircle,
  Sprout
} from 'lucide-react';
import api from '../services/api';
import AdvisorySourceBadge from '../components/AdvisorySourceBadge';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES } from '../utils/constants';

const Assistant = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = [
    { en: 'Should I irrigate today?', hi: 'क्या आज सिंचाई करनी चाहिए?', mr: 'आज पाणी देण्याची गरज आहे का?', kn: 'ಇಂದು ನೀರಾವರಿ ಮಾಡಬೇಕೆ?' },
    { en: 'When should I irrigate?', hi: 'अगली सिंचाई कब करें?', mr: 'पुढील सिंचन कधी करावे?', kn: 'ಮುಂದಿನ ನೀರಾವರಿ ಯಾವಾಗ?' },
    { en: 'How much water does my crop need?', hi: 'फसल को कितना पानी चाहिए?', mr: 'उसाला किती पाणी लागेल?', kn: 'ಬೆಳೆಗೆ ಎಷ್ಟು ನೀರು ಬೇಕು?' },
    { en: 'Why is my soil moisture low?', hi: 'मिट्टी की नमी कम क्यों है?', mr: 'जमिनीतील ओलावा का कमी झाला?', kn: 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಏಕೆ ಕಡಿಮೆಯಾಗಿದೆ?' },
    { en: 'Is rain expected?', hi: 'क्या बारिश होने वाली है?', mr: 'पाऊस पडणार आहे का?', kn: 'ಮಳೆ ಬರುವ ನಿರೀಕ್ಷೆ ಇದೆಯೇ?' },
    { en: 'What is the health of my crop?', hi: 'गन्ने की फसल का स्वास्थ्य कैसा है?', mr: 'पिकाचे आरोग्य कसे आहे?', kn: 'ಬೆಳೆಯ ಆರೋಗ್ಯ ಹೇಗಿದೆ?' }
  ];

  const fetchChatHistory = async () => {
    try {
      const res = await api.get('/assistant/history');
      if (res.data.success && res.data.data.length > 0) {
        setMessages(res.data.data);
      } else {
        // Default initial message
        setMessages([
          {
            _id: 'welcome',
            message: null,
            response: `Hello ${user?.name || 'Farmer'}! I am the Cane Advisory assistant. I am constantly monitoring your soil moisture telemetry and local weather. How can I help with your sugarcane irrigation today?`,
            timestamp: new Date()
          }
        ]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchChatHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend = null) => {
    const query = textToSend || inputMessage;
    if (!query.trim()) return;

    // Optimistically add user message
    const tempId = Date.now().toString();
    const newMsg = {
      _id: tempId,
      message: query,
      response: 'Thinking...',
      language,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputMessage('');
    setLoading(true);

    try {
      const res = await api.post('/assistant/chat', {
        message: query,
        language
      });

      if (res.data.success) {
        setMessages((prev) =>
          prev.map((m) => (m._id === tempId ? res.data.data : m))
        );
      }
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m._id === tempId
            ? { ...m, response: 'Sorry, I encountered an issue. Please try again.' }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (!window.confirm('Clear your conversation history?')) return;
    try {
      await api.delete('/assistant/clear');
      setMessages([
        {
          _id: 'welcome-cleared',
          message: null,
          response: 'Chat history cleared. How can I assist you today?',
          timestamp: new Date()
        }
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-4 flex flex-col h-[calc(100vh-80px)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-agri-800 to-agri-500 flex items-center justify-center text-white shadow-md shadow-agri-800/20">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-slate-900 text-base sm:text-lg">
                Cane Advisory Assistant
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-agri-800">
                Live
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Context-aware precision irrigation guidance in 4 languages
            </p>
          </div>
        </div>

        {/* Language & Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs">
            <Globe2 className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="bg-transparent font-bold text-slate-700 focus:outline-none cursor-pointer text-xs"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleClear}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            title="Clear Chat History"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chat Messages Window */}
      <div className="flex-1 bg-white rounded-3xl p-4 sm:p-6 border border-slate-100 shadow-sm overflow-y-auto space-y-4">
        {messages.map((msg, i) => (
          <div key={msg._id || i} className="space-y-3">
            {/* User message bubble */}
            {msg.message && (
              <div className="flex items-end justify-end gap-2">
                <div className="max-w-md rounded-2xl rounded-tr-sm bg-agri-800 text-white p-3.5 text-xs sm:text-sm font-medium shadow-sm leading-relaxed">
                  {msg.message}
                </div>
                <div className="w-7 h-7 rounded-xl bg-slate-200 flex items-center justify-center text-slate-700 text-xs font-bold shrink-0">
                  <User className="w-4 h-4" />
                </div>
              </div>
            )}

            {/* Assistant response bubble */}
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-agri-100 border border-agri-200 flex items-center justify-center text-agri-800 shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
              <div className="max-w-xl rounded-2xl rounded-tl-sm bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-800 shadow-sm leading-relaxed whitespace-pre-line">
                {msg.response}
                {msg.source && (
                  <div className="mt-2">
                    <AdvisorySourceBadge source={msg.source} reason={msg.fallbackReason} />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
        <span className="text-[11px] font-bold text-slate-400 shrink-0 mr-1 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-agri-600" /> Suggested:
        </span>
        {quickPrompts.map((p, idx) => {
          const text = p[language] || p.en;
          return (
            <button
              key={idx}
              onClick={() => handleSend(text)}
              className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 hover:text-agri-900 border border-slate-200 shadow-xs transition-all shrink-0 text-slate-700 hover:border-emerald-300"
            >
              {text}
            </button>
          );
        })}
      </div>

      {/* Input Form Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 bg-white rounded-2xl p-2 border border-slate-200 shadow-md shrink-0"
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder={`Type a message in ${LANGUAGES.find((l) => l.code === language)?.label}...`}
          className="flex-1 px-3 py-2 text-xs sm:text-sm bg-transparent focus:outline-none text-slate-800"
        />
        <button
          type="submit"
          disabled={loading || !inputMessage.trim()}
          className="p-2.5 rounded-xl bg-agri-800 hover:bg-agri-700 text-white disabled:opacity-40 transition-all"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default Assistant;
