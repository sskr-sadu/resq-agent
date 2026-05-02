"use client";
import { useRouter } from "next/navigation";
import { Shield, Users, Heart, Mic, Volume2 } from "lucide-react";
import { useEffect, useState, useRef } from "react";

const LISTEN_WINDOW_MS = 15000;
const LISTEN_RESTART_DELAY_MS = 250;
const SPEECH_FALLBACK_MS = 9000;

export default function Home() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Tap anywhere to activate voice assistant");
  const [navigating, setNavigating] = useState(false);
  const [activated, setActivated] = useState(false);
  const recognitionRef = useRef(null);
  const synthRef = useRef(null);
  const activatedRef = useRef(false);
  const navigatingRef = useRef(false);
  const recognitionActiveRef = useRef(false);
  const listeningWindowRef = useRef(false);
  const listenWindowEndsAtRef = useRef(0);
  const listenTimeoutRef = useRef(null);
  const restartTimeoutRef = useRef(null);
  const speechFallbackRef = useRef(null);
  const finalTranscriptRef = useRef("");
  const micAccessGrantedRef = useRef(false);
  const micAccessCheckingRef = useRef(false);

  useEffect(() => {
    setTimeout(() => setShow(true), 300);
    synthRef.current = window.speechSynthesis;

    // Chrome fix — keep speech synthesis alive
    const chromeFix = setInterval(() => {
      if (synthRef.current?.speaking) {
        synthRef.current.pause();
        synthRef.current.resume();
      }
    }, 10000);

    // Setup speech recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.maxAlternatives = 5;

      recognition.onstart = () => {
        recognitionActiveRef.current = true;
        setListening(true);
        const secondsLeft = Math.ceil(Math.max(0, listenWindowEndsAtRef.current - Date.now()) / 1000);
        setStatusMsg(`🎤 Listening for ${secondsLeft || 15}s... say "I need help" or "I am a responder"`);
      };

      recognition.onresult = (event) => {
        let text = "";
        let interimText = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript?.toLowerCase().trim();

          if (result.isFinal && transcript) {
            text = transcript;
            break;
          }

          if (transcript) interimText = transcript;
        }

        if (!text) {
          if (interimText) {
            setTranscript(interimText);
            setStatusMsg(`Heard "${interimText}"... keep speaking`);
          }
          return;
        }

        finalTranscriptRef.current = text;
        setTranscript(text);
        setListening(false);
        stopListeningWindow();
        handleVoiceResponse(text);
      };

      recognition.onerror = (e) => {
        recognitionActiveRef.current = false;
        setListening(false);
        if (e.error === "not-allowed") {
          stopListeningWindow();
          setStatusMsg("❌ Microphone blocked. Please allow mic access.");
        } else if (e.error === "audio-capture") {
          stopListeningWindow();
          setStatusMsg("❌ No microphone detected. Please check your microphone.");
        } else if (e.error === "no-speech") {
          setStatusMsg("No speech yet. Still listening...");
        } else {
          setStatusMsg("Listening paused. Trying again...");
        }
      };

      recognition.onend = () => {
        recognitionActiveRef.current = false;
        setListening(false);

        if (shouldKeepListening()) {
          const secondsLeft = Math.ceil((listenWindowEndsAtRef.current - Date.now()) / 1000);
          setStatusMsg(`🎤 Still listening... ${secondsLeft}s left`);
          restartTimeoutRef.current = setTimeout(() => {
            startRecognition(false);
          }, LISTEN_RESTART_DELAY_MS);
        }
      };

      recognitionRef.current = recognition;
    } else {
      setTimeout(() => {
        setStatusMsg("Voice not supported. Please tap a button below.");
      }, 0);
    }

    return () => {
      clearInterval(chromeFix);
      clearListeningTimers();
      clearSpeechFallback();
      listeningWindowRef.current = false;
      if (synthRef.current) synthRef.current.cancel();
      try { recognitionRef.current?.stop(); } catch(e) {}
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearListeningTimers() {
    if (listenTimeoutRef.current) clearTimeout(listenTimeoutRef.current);
    if (restartTimeoutRef.current) clearTimeout(restartTimeoutRef.current);
    listenTimeoutRef.current = null;
    restartTimeoutRef.current = null;
  }

  function clearSpeechFallback() {
    if (speechFallbackRef.current) clearTimeout(speechFallbackRef.current);
    speechFallbackRef.current = null;
  }

  function withSpeechFallback(onFinish, timeoutMs = SPEECH_FALLBACK_MS) {
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      clearSpeechFallback();
      setSpeaking(false);
      onFinish();
    };

    clearSpeechFallback();
    speechFallbackRef.current = setTimeout(finish, timeoutMs);
    return finish;
  }

  function shouldKeepListening() {
    return (
      listeningWindowRef.current &&
      !navigatingRef.current &&
      !finalTranscriptRef.current &&
      Date.now() < listenWindowEndsAtRef.current
    );
  }

  function stopListeningWindow() {
    clearListeningTimers();
    listeningWindowRef.current = false;
    try { recognitionRef.current?.stop(); } catch(e) {}
  }

  async function ensureMicrophoneAccess() {
    if (micAccessGrantedRef.current) return true;
    if (micAccessCheckingRef.current) return false;

    if (!navigator.mediaDevices?.getUserMedia) {
      clearListeningTimers();
      listeningWindowRef.current = false;
      setListening(false);
      setStatusMsg("❌ This browser cannot access a microphone. Try Chrome, Brave, or Safari.");
      return false;
    }

    micAccessCheckingRef.current = true;
    setStatusMsg("Requesting microphone access... choose Allow if prompted.");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      micAccessGrantedRef.current = true;
      setStatusMsg("Microphone access granted. Listening...");
      return true;
    } catch (error) {
      clearListeningTimers();
      listeningWindowRef.current = false;
      setListening(false);

      if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
        setStatusMsg("❌ Microphone blocked by browser or macOS. Please allow mic access, then reload.");
      } else if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
        setStatusMsg("❌ No microphone found. Please connect or enable a microphone.");
      } else {
        setStatusMsg(`❌ Microphone unavailable: ${error?.name || "unknown error"}.`);
      }

      return false;
    } finally {
      micAccessCheckingRef.current = false;
    }
  }

  async function startRecognition(resetWindow = true) {
    if (!recognitionRef.current || navigatingRef.current) return;
    if (recognitionActiveRef.current) return;

    const hasMicAccess = await ensureMicrophoneAccess();
    if (!hasMicAccess || navigatingRef.current) return;

    if (resetWindow || !listeningWindowRef.current) {
      clearListeningTimers();
      finalTranscriptRef.current = "";
      listeningWindowRef.current = true;
      listenWindowEndsAtRef.current = Date.now() + LISTEN_WINDOW_MS;

      listenTimeoutRef.current = setTimeout(() => {
        if (finalTranscriptRef.current || navigatingRef.current) return;
        listeningWindowRef.current = false;
        setListening(false);
        try { recognitionRef.current?.stop(); } catch(e) {}
        setStatusMsg("I did not hear a response. Tap replay instructions or use a button below.");
      }, LISTEN_WINDOW_MS);
    }

    try {
      recognitionRef.current.start();
    } catch (e) {
      console.log("Recognition start error:", e);
    }
  }

  // Called directly inside click — no setTimeout so Chrome allows speech
  const activate = () => {
    if (activatedRef.current) return;
    activatedRef.current = true;
    setActivated(true);

    if (synthRef.current) {
      synthRef.current.cancel();
      if (synthRef.current.paused) synthRef.current.resume();
    }

    setSpeaking(false);
    setStatusMsg('🎤 Listening... say "I need help" or "I am a responder"');
    startRecognition();
  };

  const speakThenListen = (text, onEnd) => {
    if (!synthRef.current) {
      if (onEnd) onEnd();
      return;
    }
    synthRef.current.cancel();
    if (synthRef.current.paused) synthRef.current.resume();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setSpeaking(true);
      setStatusMsg("🔊 Speaking...");
    };

    const finishSpeech = withSpeechFallback(() => {
      if (onEnd) onEnd();
    });

    utterance.onend = finishSpeech;
    utterance.onerror = finishSpeech;

    synthRef.current.speak(utterance);
  };

  function handleVoiceResponse(text) {
    if (!text) {
      if (!navigatingRef.current) setTimeout(() => startRecognition(), 1000);
      return;
    }

    const needsHelp = [
      "help", "assistance", "need", "disability",
      "hurt", "emergency", "sick", "injured", "assist",
      "i need", "need help", "need assistance"
    ].some(w => text.includes(w));

    const isResponder = [
      "responder", "respond", "rescue", "paramedic",
      "firefighter", "nurse", "doctor", "caregiver",
      "volunteer", "police", "fire", "medic",
      "i am a", "i'm a", "emergency responder", "first responder"
    ].some(w => text.includes(w));

    if (needsHelp && !isResponder) {
      navigatingRef.current = true;
      setNavigating(true);
      setStatusMsg("✓ Taking you to assistance portal...");
      speakThenListen("Taking you to the assistance portal now.", () => {
        router.push("/auth");
      });
    } else if (isResponder) {
      navigatingRef.current = true;
      setNavigating(true);
      setStatusMsg("✓ Taking you to responder portal...");
      speakThenListen("Taking you to the responder portal now.", () => {
        router.push("/responder");
      });
    } else {
      setStatusMsg(`Heard: "${text}" — Try saying "I need help" or "I am a responder"`);
      speakThenListen(
        `I heard you say ${text}, but I didn't understand. Please say I need help, or I am a responder.`,
        () => {
          if (!navigatingRef.current) setTimeout(() => startRecognition(), 500);
        }
      );
    }
  }

  const handleButtonClick = (e, type) => {
    e.stopPropagation();
    navigatingRef.current = true;
    setNavigating(true);
    stopListeningWindow();
    try { recognitionRef.current?.stop(); } catch(e) {}

    if (!activatedRef.current) {
      activatedRef.current = true;
      setActivated(true);
    }

    if (!synthRef.current) {
      router.push(type === "user" ? "/auth" : "/responder");
      return;
    }

    synthRef.current.cancel();
    if (synthRef.current.paused) synthRef.current.resume();

    const msg = type === "user"
      ? "Taking you to the assistance portal."
      : "Taking you to the responder portal.";

    const utterance = new SpeechSynthesisUtterance(msg);
    utterance.rate = 0.9;
    utterance.onstart = () => setSpeaking(true);

    const finishSpeech = withSpeechFallback(() => {
      router.push(type === "user" ? "/auth" : "/responder");
    }, 3500);

    utterance.onend = finishSpeech;
    utterance.onerror = finishSpeech;
    synthRef.current.speak(utterance);
  };

  const replayInstructions = (e) => {
    e.stopPropagation();
    stopListeningWindow();
    try { recognitionRef.current?.stop(); } catch(e) {}

    if (!synthRef.current) return;
    synthRef.current.cancel();
    if (synthRef.current.paused) synthRef.current.resume();

    const utterance = new SpeechSynthesisUtterance(
      "Do you need assistance, or are you an emergency responder? Say I need help, or I am a responder."
    );
    utterance.rate = 0.85;
    utterance.onstart = () => setSpeaking(true);
    const finishSpeech = withSpeechFallback(() => {
      if (!navigatingRef.current) setTimeout(() => startRecognition(), 300);
    });
    utterance.onend = finishSpeech;
    utterance.onerror = finishSpeech;
    synthRef.current.speak(utterance);
  };

  return (
    <main
      className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-6 relative overflow-hidden"
      onClick={activate}
    >
      <div className="absolute top-20 left-10 w-64 h-64 bg-blue-500 rounded-full opacity-5 blur-3xl" />
      <div className="absolute bottom-20 right-10 w-64 h-64 bg-red-500 rounded-full opacity-5 blur-3xl" />

      {/* Header */}
      <div className={`text-center mb-8 transition-all duration-1000 ${show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>
        <div className="flex items-center justify-center mb-6">
          <div className={`bg-red-500 rounded-full p-5 shadow-lg shadow-red-500/30 transition-all duration-300 ${speaking ? "scale-110 shadow-red-500/60" : ""}`}>
            <Shield className="text-white w-12 h-12" />
          </div>
        </div>
        <h1 className="text-5xl font-bold text-white mb-3">ResQ Agent</h1>
        <p className="text-blue-300 text-lg max-w-md mx-auto">
          AI-powered emergency response for individuals with disabilities
        </p>
      </div>

      {/* Voice Status */}
      <div className={`mb-8 flex flex-col items-center gap-3 transition-all duration-500 ${show ? "opacity-100" : "opacity-0"}`}>

        <div className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
          navigating ? "bg-green-500 shadow-lg shadow-green-500/50" :
          listening ? "bg-red-500 shadow-lg shadow-red-500/50 scale-110" :
          speaking ? "bg-blue-500 shadow-lg shadow-blue-500/50 scale-105" :
          activated ? "bg-white/10 border-2 border-white/20" :
          "bg-white/5 border-2 border-white/10"
        }`}>
          {navigating ? (
            <span className="text-4xl">✓</span>
          ) : listening ? (
            <div className="flex flex-col items-center gap-1">
              <Mic className="w-8 h-8 text-white" />
              <div className="flex gap-0.5">
                {[1, 2, 3].map(i => (
                  <div
                    key={i}
                    className="w-1 bg-white rounded-full animate-bounce"
                    style={{ height: "8px", animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          ) : speaking ? (
            <Volume2 className="w-8 h-8 text-white" />
          ) : (
            <Mic className={`w-8 h-8 ${activated ? "text-white/70" : "text-white/30"}`} />
          )}
        </div>

        <p className={`text-sm font-medium text-center max-w-xs px-4 transition-all ${
          listening ? "text-red-300" :
          speaking ? "text-blue-300" :
          navigating ? "text-green-300" :
          "text-white/50"
        }`}>
          {statusMsg}
        </p>

        {transcript && !navigating && (
          <p className="text-white/30 text-xs italic">You said: &quot;{transcript}&quot;</p>
        )}

        {activated && !listening && !navigating && !speaking && (
          <button
            onClick={replayInstructions}
            className="text-white/30 text-xs hover:text-white/60 transition-all underline mt-1"
          >
            🔊 Replay instructions
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 w-full max-w-sm mb-5">
        <div className="flex-1 h-px bg-white/10" />
        <p className="text-white/20 text-xs uppercase tracking-wider">or tap below</p>
        <div className="flex-1 h-px bg-white/10" />
      </div>

      {/* Buttons */}
      <div className={`w-full max-w-sm space-y-4 transition-all duration-1000 delay-300 ${show ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}>

        <button
          onClick={(e) => handleButtonClick(e, "user")}
          disabled={navigating}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-2xl p-6 flex items-center gap-4 shadow-lg shadow-blue-500/20 transition-all active:scale-95 border border-blue-500/30 disabled:opacity-60"
        >
          <div className="bg-blue-500 rounded-xl p-3">
            <Heart className="w-7 h-7" />
          </div>
          <div className="text-left">
            <p className="font-bold text-xl">I Need Assistance</p>
            <p className="text-blue-300 text-sm">Individual with disability</p>
          </div>
        </button>

        <button
          onClick={(e) => handleButtonClick(e, "responder")}
          disabled={navigating}
          className="w-full bg-red-600 hover:bg-red-500 text-white rounded-2xl p-6 flex items-center gap-4 shadow-lg shadow-red-500/20 transition-all active:scale-95 border border-red-500/30 disabled:opacity-60"
        >
          <div className="bg-red-500 rounded-xl p-3">
            <Users className="w-7 h-7" />
          </div>
          <div className="text-left">
            <p className="font-bold text-xl">I Am a Responder</p>
            <p className="text-red-300 text-sm">Emergency responder access</p>
          </div>
        </button>

      </div>

      <div className={`mt-10 flex gap-6 transition-all duration-1000 delay-500 ${show ? "opacity-100" : "opacity-0"}`}>
        {["Safe & Secure", "AI-Powered", "Real-time"].map(label => (
          <p key={label} className="text-xs text-blue-400 font-medium">{label}</p>
        ))}
      </div>

      {!activated && (
        <div className="fixed bottom-8 left-0 right-0 text-center">
          <p className="text-white/40 text-sm animate-pulse">
            👆 Tap anywhere to activate voice assistant
          </p>
        </div>
      )}

    </main>
  );
}
