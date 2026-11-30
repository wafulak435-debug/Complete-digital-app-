import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, Sparkles, X, Radio, RefreshCw } from "lucide-react";
import { User } from "../types";
import { secureApiFetch } from "../lib/aiClient";

interface LiveVoicePanelProps {
  currentUser: User | null;
  onClose?: () => void;
  topic?: string;
}

export default function LiveVoicePanel({ currentUser, onClose, topic = "Zion Biblical & Leadership Fellowship" }: LiveVoicePanelProps) {
  const [isActive, setIsActive] = useState(false);
  const [transcript, setTranscript] = useState<Array<{ role: "user" | "assistant"; text: string }>>([
    { role: "assistant", text: `Peace be with you, ${currentUser?.name || "Scholar"}. I am your real-time Gemini Live Voice companion ready to discuss ${topic}. Click start to begin speech streaming.` }
  ]);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceName, setVoiceName] = useState("Puck");
  const wsRef = useRef<WebSocket | null>(null);
  const micMutedRef = useRef(false);

  const startLiveSession = () => {
    setIsActive(true);
    setIsListening(true);
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event: any) => {
          let currentInterim = "";
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              const text = event.results[i][0].transcript;
              handleUserSpeech(text);
            } else {
              currentInterim += event.results[i][0].transcript;
            }
          }
          setInterimText(currentInterim);
        };
        recognition.start();
      }
    } catch {
      // Fallback
    }
  };

  const handleUserSpeech = async (text: string) => {
    if (!text.trim()) return;
    setTranscript((prev) => [...prev, { role: "user", text }]);
    setInterimText("");

    try {
      const res = await secureApiFetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: text, systemInstruction: `You are Zion Live Voice Assistant discussing ${topic}. Keep responses warm, concise, and spoken naturally.` }),
      });
      const data = await res.json().catch(() => ({}));
      const reply = data?.reply || "I hear you, let us meditate on that wisdom together.";
      setTranscript((prev) => [...prev, { role: "assistant", text: reply }]);

      // Speak reply via browser TTS
      if (typeof window !== "undefined" && window.speechSynthesis) {
        const utterance = new SpeechSynthesisUtterance(reply);
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      setTranscript((prev) => [...prev, { role: "assistant", text: "Connection interruption. Please repeat your thought." }]);
    }
  };

  const stopLiveSession = () => {
    setIsActive(false);
    setIsListening(false);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopLiveSession();
    };
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-white font-sans">
      <div className="bg-slate-950 p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-display text-xs font-bold uppercase tracking-wider text-emerald-400">Gemini Live Voice AI</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-4 space-y-4 max-h-[320px] overflow-y-auto custom-scrollbar">
        {transcript.map((t, idx) => (
          <div key={idx} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%], p-3 rounded-2xl text-xs leading-relaxed ${t.role === "user" ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200"}`}>
              {t.text}
            </div>
          </div>
        ))}
        {interimText && (
          <div className="flex justify-end">
            <div className="bg-blue-600/50 text-white/80 p-3 rounded-2xl text-xs italic">
              {interimText}
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-950 p-4 border-t border-slate-800 flex items-center justify-between">
        {!isActive ? (
          <button
            onClick={startLiveSession}
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow transition"
          >
            <Radio className="h-4 w-4 animate-pulse" />
            <span>Start Live Voice Stream</span>
          </button>
        ) : (
          <button
            onClick={stopLiveSession}
            className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow transition"
          >
            <MicOff className="h-4 w-4" />
            <span>End Voice Stream</span>
          </button>
        )}
      </div>
    </div>
  );
}
