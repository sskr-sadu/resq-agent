"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, ChevronRight, ChevronLeft, Check } from "lucide-react";
import { registerUser } from "@/lib/auth";

const steps = ["Personal Info", "Disability Info", "Medical Devices", "Emergency Contact"];

export default function Register() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    password: "",
    disabilityType: "",
    mobilityStatus: "",
    communicationPref: "",
    devices: [],
    medications: "",
    needsRefrigeration: false,
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactEmail: "",
    emergencyContactRelation: "",
  });

  const update = (field, value) => setForm({ ...form, [field]: value });

  const toggleDevice = (device) => {
    const updated = form.devices.includes(device)
      ? form.devices.filter(d => d !== device)
      : [...form.devices, device];
    update("devices", updated);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      await registerUser(form);
      setRegistered(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const disabilityTypes = [
    "Mobility Impairment", "Visual Impairment", "Hearing Impairment",
    "Cognitive Disability", "Chronic Illness", "Mental Health Condition", "Other"
  ];

  const mobilityOptions = [
    "Fully Mobile", "Uses Cane/Walker", "Uses Wheelchair", "Bedridden", "Needs Assistance"
  ];

  const commOptions = [
    "Text/SMS", "Audio/Phone Call", "Large Text Display", "Sign Language", "Braille"
  ];

  const deviceOptions = [
    "Ventilator", "Oxygen Concentrator", "Wheelchair (Electric)",
    "Insulin Pump", "Heart Monitor", "Dialysis Machine",
    "Feeding Tube", "Hearing Aid", "CPAP Machine", "None"
  ];

  if (registered) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="bg-white rounded-2xl p-6 shadow-lg text-center">
            <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="font-bold text-gray-800 text-2xl mb-2">You&apos;re All Set!</h2>
            <p className="text-gray-400 text-sm mb-6">
              Your emergency profile has been created. In case of emergency, 
              your emergency contact will be notified automatically.
            </p>

            <div className="bg-green-50 rounded-xl p-4 border border-green-200 mb-6 text-left space-y-2">
              <p className="text-green-800 text-sm font-bold">✓ Profile created</p>
              <p className="text-green-700 text-sm">✓ Emergency contact saved</p>
              <p className="text-green-700 text-sm">✓ AI monitoring activated</p>
              <p className="text-green-700 text-sm">✓ Responder network connected</p>
            </div>

            <button
              onClick={() => router.push("/user")}
              className="w-full bg-blue-600 text-white rounded-xl p-3 font-bold"
            >
              Go to My Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">

        <div className="flex items-center gap-2 mb-6">
          <div className="bg-red-500 rounded-full p-2">
            <Shield className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-gray-800 text-lg">ResQ Agent</span>
        </div>

        <div className="mb-6">
          <div className="flex justify-between mb-3">
            {steps.map((s, i) => (
              <div key={s} className="flex flex-col items-center gap-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${i < step ? "bg-green-500 text-white" : i === step ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-400"}`}>
                  {i < step ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                <span className="text-xs text-gray-400 hidden sm:block">{s}</span>
              </div>
            ))}
          </div>
          <div className="bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 rounded-full h-2 transition-all"
              style={{ width: `${(step / (steps.length - 1)) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="font-bold text-gray-800 text-xl mb-1">{steps[step]}</h2>
          <p className="text-gray-400 text-sm mb-6">Step {step + 1} of {steps.length}</p>

          {step === 0 && (
            <div className="space-y-4">
              {[
                { label: "Full Name", field: "name", placeholder: "Sarah Johnson", type: "text" },
                { label: "Home Address", field: "address", placeholder: "123 Main St, Houston, TX", type: "text" },
                { label: "Phone Number", field: "phone", placeholder: "+1 (555) 000-0000", type: "tel" },
                { label: "Email Address", field: "email", placeholder: "sarah@email.com", type: "email" },
                { label: "Password", field: "password", placeholder: "••••••••", type: "password" },
              ].map(({ label, field, placeholder, type }) => (
                <div key={field}>
                  <label className="text-sm font-medium text-gray-600 block mb-1">{label}</label>
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={form[field]}
                    onChange={e => update(field, e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="text-sm font-medium text-gray-600 block mb-2">Disability Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {disabilityTypes.map(type => (
                    <button
                      key={type}
                      onClick={() => update("disabilityType", type)}
                      className={`p-3 rounded-xl text-sm text-left border transition-all ${form.disabilityType === type ? "bg-blue-600 text-white border-blue-600" : "bg-gray-50 text-gray-700 border-gray-200"}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 block mb-2">Mobility Status</label>
                <div className="space-y-2">
                  {mobilityOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => update("mobilityStatus", opt)}
                      className={`w-full p-3 rounded-xl text-sm text-left border transition-all ${form.mobilityStatus === opt ? "bg-blue-600 text-white border-blue-600" : "bg-gray-50 text-gray-700 border-gray-200"}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 block mb-2">Preferred Communication</label>
                <div className="grid grid-cols-2 gap-2">
                  {commOptions.map(opt => (
                    <button
                      key={opt}
                      onClick={() => update("communicationPref", opt)}
                      className={`p-3 rounded-xl text-sm text-left border transition-all ${form.communicationPref === opt ? "bg-blue-600 text-white border-blue-600" : "bg-gray-50 text-gray-700 border-gray-200"}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="text-sm font-medium text-gray-600 block mb-2">Medical Devices (select all that apply)</label>
                <div className="grid grid-cols-2 gap-2">
                  {deviceOptions.map(device => (
                    <button
                      key={device}
                      onClick={() => toggleDevice(device)}
                      className={`p-3 rounded-xl text-sm text-left border transition-all ${form.devices.includes(device) ? "bg-blue-600 text-white border-blue-600" : "bg-gray-50 text-gray-700 border-gray-200"}`}
                    >
                      {device}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 block mb-1">Medications</label>
                <textarea
                  placeholder="List any medications you take regularly..."
                  value={form.medications}
                  onChange={e => update("medications", e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 h-24 resize-none"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => update("needsRefrigeration", !form.needsRefrigeration)}
                  className={`w-12 h-6 rounded-full transition-all relative ${form.needsRefrigeration ? "bg-blue-600" : "bg-gray-300"}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-all ${form.needsRefrigeration ? "left-6" : "left-0.5"}`} />
                </button>
                <label className="text-sm text-gray-700">Medications need refrigeration</label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                <p className="text-blue-800 text-sm font-medium">🚨 Emergency Contact</p>
                <p className="text-blue-600 text-xs mt-1">
                  In case of emergency, this person will be automatically 
                  called, texted, and emailed immediately.
                </p>
              </div>
              {[
                { label: "Contact Name", field: "emergencyContactName", placeholder: "John Johnson", type: "text" },
                { label: "Contact Phone", field: "emergencyContactPhone", placeholder: "+1 (555) 000-0000", type: "tel" },
                { label: "Contact Email", field: "emergencyContactEmail", placeholder: "john@email.com", type: "email" },
                { label: "Relationship", field: "emergencyContactRelation", placeholder: "Spouse, Parent, Friend...", type: "text" },
              ].map(({ label, field, placeholder, type }) => (
                <div key={field}>
                  <label className="text-sm font-medium text-gray-600 block mb-1">{label}</label>
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={form[field]}
                    onChange={e => update(field, e.target.value)}
                    className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl mt-4">{error}</p>
          )}

          <div className="flex gap-3 mt-6">
            <button
              onClick={() => step > 0 ? setStep(step - 1) : router.push("/auth")}
              className="flex-1 border border-gray-200 text-gray-700 rounded-xl p-3 font-medium flex items-center justify-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            {step < steps.length - 1 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex-1 bg-blue-600 text-white rounded-xl p-3 font-medium flex items-center justify-center gap-2"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 bg-green-500 text-white rounded-xl p-3 font-bold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <><Check className="w-4 h-4" /> Complete Registration</>
                )}
              </button>
            )}
          </div>

          <div className="mt-4 text-center">
            <p className="text-gray-400 text-sm">
              Already have an account?{" "}
              <button onClick={() => router.push("/login")} className="text-blue-600 font-medium">
                Login here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
