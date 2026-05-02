"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Shield, Mic, MicOff, Check, Volume2, ChevronRight } from "lucide-react";
import { registerUser } from "@/lib/auth";

const questions = [
  {
    id: "name",
    question: "What is your full name?",
    type: "text",
    placeholder: "e.g. Sarah Johnson",
  },
  {
    id: "address",
    question: "What is your home address?",
    type: "text",
    placeholder: "e.g. 123 Main St, Houston TX",
  },
  {
    id: "phone",
    question: "What is your phone number?",
    type: "tel",
    placeholder: "e.g. 555-123-4567",
  },
  {
    id: "email",
    question: "What is your email address?",
    type: "email",
    placeholder: "e.g. sarah@email.com",
  },
  {
    id: "password",
    question: "Please create a password for your account.",
    type: "password",
    placeholder: "Enter a secure password",
  },
  {
    id: "disabilityType",
    question: "What type of disability do you have?",
    type: "choice",
    options: [
      "Mobility Impairment", "Visual Impairment", "Hearing Impairment",
      "Cognitive Disability", "Chronic Illness", "Mental Health Condition", "Other"
    ],
  },
  {
    id: "mobilityStatus",
    question: "What is your mobility status?",
    type: "choice",
    options: [
      "Fully Mobile", "Uses Cane/Walker", "Uses Wheelchair",
      "Bedridden", "Needs Assistance"
    ],
  },
  {
    id: "communicationPref",
    question: "How do you prefer to communicate?",
    type: "choice",
    options: [
      "Text/SMS", "Audio/Phone Call", "Large Text Display",
      "Sign Language", "Braille"
    ],
  },
  {
    id: "devices",
    question: "Do you use any medical devices? Say or tap all that apply.",
    type: "multi",
    options: [
      "Ventilator", "Oxygen Concentrator", "Wheelchair",
      "Insulin Pump", "Heart Monitor", "Dialysis Machine",
      "Hearing Aid", "CPAP Machine", "None"
    ],
  },
  {
    id: "needsRefrigeration",
    question: "Do your medications need refrigeration?",
    type: "choice",
    options: ["Yes", "No"],
  },
  {
    id: "emergencyContactName",
    question: "What is the name of your emergency contact?",
    type: "text",
    placeholder: "e.g. John Johnson",
  },
  {
    id: "emergencyContactPhone",
    question: "What is your emergency contact's phone number?",
    type: "tel",
    placeholder: "e.g. 555-987-6543",
  },
  {
    id: "emergencyContactRelation",
    question: "What is your relationship with this contact?",
    type: "text",
    placeholder: "e.g. Spouse, Parent, Friend",
  },
];

export default function VoiceRegister() {
  const router = useRouter();
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState({});
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [voiceMode, setVoiceMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);
  const [linkCode, setLinkCode] = useState("");
  const recognitionRef = useRef(null);
  const synthRef = useRef(null);

  const question = questions[currentQ];
  const progress = ((currentQ) / questions.length) * 100;

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = "en-US";

      recognitionRef.current.onresult = (event) => {
        const result = event.results[event.results.length - 1];
        const text = result[0].transcript;
        setTranscript(text);
        if (result.isFinal) {
          setInputValue(text);
          setListening(false);
        }
      };

      recognitionRef.current.onend = () => setListening(false);
      recognitionRef.current.onerror = () => setListening(false);
    }

    return () => {
      if (synthRef.current) synthRef.current.cancel();
    };
  }, []);

  useEffect(() => {
    const resetTimer = setTimeout(() => {
      if (voiceMode) {
        speakQuestion(question.question);
      }
      setInputValue("");
      setTranscript("");
      setSelectedOptions([]);
    }, 0);

    return () => clearTimeout(resetTimer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQ, voiceMode]);

  function speakQuestion(text) {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => {
      setSpeaking(false);
      if (voiceMode && question.type === "text" || question.type === "tel" || question.type === "email" || question.type === "password") {
        setTimeout(() => startListening(), 500);
      }
    };
    synthRef.current.speak(utterance);
  }

  function startListening() {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.start();
      setListening(true);
      setTranscript("");
    } catch (e) {}
  }

  const stopListening = () => {
    if (recognitionRef.current) recognitionRef.current.stop();
    setListening(false);
  };

  const toggleOption = (opt) => {
    if (question.type === "multi") {
      setSelectedOptions(prev =>
        prev.includes(opt) ? prev.filter(o => o !== opt) : [...prev, opt]
      );
    } else {
      setSelectedOptions([opt]);
      setTimeout(() => handleNext(opt), 300);
    }
  };

  const handleNext = async (directValue) => {
    const q = question;
    let value;

    if (directValue !== undefined) {
      value = directValue;
    } else if (q.type === "multi") {
      value = selectedOptions;
    } else if (q.type === "choice") {
      value = selectedOptions[0];
    } else {
      value = inputValue;
    }

    if (!value || (Array.isArray(value) && value.length === 0)) return;

    const newAnswers = { ...answers, [q.id]: value };
    setAnswers(newAnswers);

    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      await submitForm(newAnswers);
    }
  };

  const submitForm = async (finalAnswers) => {
    setLoading(true);
    setError("");
    try {
      const form = {
        name: finalAnswers.name || "",
        address: finalAnswers.address || "",
        phone: finalAnswers.phone || "",
        email: finalAnswers.email || "",
        password: finalAnswers.password || "",
        disabilityType: finalAnswers.disabilityType || "",
        mobilityStatus: finalAnswers.mobilityStatus || "",
        communicationPref: finalAnswers.communicationPref || "",
        devices: finalAnswers.devices || [],
        medications: "",
        needsRefrigeration: finalAnswers.needsRefrigeration === "Yes",
        emergencyContactName: finalAnswers.emergencyContactName || "",
        emergencyContactPhone: finalAnswers.emergencyContactPhone || "",
        emergencyContactRelation: finalAnswers.emergencyContactRelation || "",
      };
      const { linkCode: code } = await registerUser(form);
      setLinkCode(code);
      setRegistered(true);
      if (synthRef.current) {
        const utterance = new SpeechSynthesisUtterance(
          `Registration complete! Your link code is ${code.split("").join(" ")}. Please share this code with your emergency responder.`
        );
        synthRef.current.speak(utterance);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (registered) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="bg-white rounded-2xl p-6 shadow-lg text-center">
            <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="font-bold text-gray-800 text-2xl mb-2">Registration Complete!</h2>
            <p className="text-gray-400 text-sm mb-6">Your account has been created.</p>
            <div className="bg-blue-50 rounded-xl p-4 border border-blue-200 mb-6">
              <p className="text-blue-800 text-sm font-medium mb-2">Your Link Code</p>
              <p className="text-3xl font-bold text-blue-600 tracking-widest">{linkCode}</p>
              <p className="text-blue-600 text-xs mt-2">Share this with your emergency responder</p>
            </div>
            <button
              onClick={() => router.push("/user")}
              className="w-full bg-blue-600 text-white rounded-xl p-3 font-bold"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col p-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-8 mt-4">
        <div className="flex items-center gap-2">
          <div className="bg-red-500 rounded-full p-2">
            <Shield className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-white text-lg">ResQ Agent</span>
        </div>
        <button
          onClick={() => setVoiceMode(!voiceMode)}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${voiceMode ? "bg-blue-600 text-white" : "bg-white/10 text-white"}`}
        >
          {voiceMode ? "🎤 Voice Mode" : "⌨️ Text Mode"}
        </button>
      </div>

      {/* Progress */}
      <div className="mb-8">
        <div className="flex justify-between mb-2">
          <p className="text-blue-300 text-xs">Question {currentQ + 1} of {questions.length}</p>
          <p className="text-blue-300 text-xs">{Math.round(progress)}% complete</p>
        </div>
        <div className="bg-white/10 rounded-full h-2">
          <div
            className="bg-blue-500 rounded-full h-2 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Question */}
      <div className="flex-1 flex flex-col justify-center">

        {/* Voice indicator */}
        {voiceMode && (
          <div className="flex justify-center mb-6">
            <div className={`rounded-full p-6 transition-all ${speaking ? "bg-blue-500/30 animate-pulse" : listening ? "bg-red-500/30 animate-pulse" : "bg-white/10"}`}>
              {speaking ? (
                <Volume2 className="w-10 h-10 text-blue-400" />
              ) : listening ? (
                <Mic className="w-10 h-10 text-red-400" />
              ) : (
                <Mic className="w-10 h-10 text-white/40" />
              )}
            </div>
          </div>
        )}

        {/* Status text */}
        {voiceMode && (
          <p className="text-center text-blue-300 text-sm mb-4">
            {speaking ? "Listening to question..." : listening ? "Listening to your answer..." : "Tap mic to speak or choose below"}
          </p>
        )}

        {/* Question text */}
        <div className="bg-white/10 rounded-2xl p-5 mb-6 border border-white/10">
          <p className="text-white text-xl font-medium text-center">{question.question}</p>
          {voiceMode && transcript && (
            <p className="text-blue-300 text-sm text-center mt-3 italic">&quot;{transcript}&quot;</p>
          )}
        </div>

        {/* Answer area */}
        {(question.type === "choice" || question.type === "multi") && (
          <div className="grid grid-cols-2 gap-2 mb-6">
            {question.options.map(opt => (
              <button
                key={opt}
                onClick={() => toggleOption(opt)}
                className={`p-3 rounded-xl text-sm font-medium border transition-all ${
                  selectedOptions.includes(opt)
                    ? "bg-blue-600 text-white border-blue-500"
                    : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {(question.type === "text" || question.type === "tel" || question.type === "email" || question.type === "password") && (
          <div className="mb-6">
            <input
              type={question.type}
              placeholder={question.placeholder}
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-xl p-4 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg"
            />
          </div>
        )}

        {/* Voice mic button */}
        {voiceMode && (question.type === "text" || question.type === "tel" || question.type === "email") && (
          <button
            onClick={listening ? stopListening : startListening}
            className={`w-full py-4 rounded-xl font-bold text-white mb-4 transition-all ${listening ? "bg-red-600 animate-pulse" : "bg-white/10 border border-white/20"}`}
          >
            {listening ? "🎤 Listening... Tap to stop" : "🎤 Tap to speak"}
          </button>
        )}

        {/* Next button */}
        {(question.type === "text" || question.type === "tel" || question.type === "email" || question.type === "password" || question.type === "multi") && (
          <button
            onClick={() => handleNext()}
            disabled={loading || (!inputValue && selectedOptions.length === 0)}
            className="w-full bg-blue-600 text-white rounded-xl py-4 font-bold flex items-center justify-center gap-2 disabled:opacity-40 transition-all"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                {currentQ === questions.length - 1 ? "Complete Registration" : "Next"}
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </button>
        )}

        {error && (
          <p className="text-red-400 text-sm text-center mt-4 bg-red-500/10 p-3 rounded-xl">{error}</p>
        )}

      </div>

      {/* Skip voice */}
      {voiceMode && (
        <button
          onClick={() => setVoiceMode(false)}
          className="text-center text-white/40 text-sm mt-4"
        >
          Can&apos;t use voice? Switch to text mode
        </button>
      )}

    </div>
  );
}
