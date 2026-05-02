"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  LogIn,
  Shield,
  UserPlus,
} from "lucide-react";
import { loginResponder, registerResponder } from "@/lib/auth";

const roles = [
  "Paramedic",
  "Firefighter",
  "Police Officer",
  "Nurse/Doctor",
  "Social Worker",
  "Volunteer",
  "Family Member",
  "Caregiver",
  "Other",
];

const skillOptions = [
  "First Aid",
  "CPR",
  "Medical",
  "EMT",
  "Physical Rescue",
  "Evacuation",
  "Wheelchair Assistance",
  "Sign Language",
  "Mental Health Support",
  "Disability Support",
  "Vehicle Transport",
  "Firefighting",
  "Water Rescue",
  "Search and Rescue",
];

const emptyRegisterForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  role: "",
  organization: "",
  experience: "",
  skills: [],
};

export default function ResponderAuth() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState(emptyRegisterForm);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateLogin = (field, value) => {
    setLoginForm(prev => ({ ...prev, [field]: value }));
  };

  const updateRegister = (field, value) => {
    setRegisterForm(prev => ({ ...prev, [field]: value }));
  };

  const toggleSkill = (skill) => {
    setRegisterForm(prev => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter(item => item !== skill)
        : [...prev.skills, skill],
    }));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    if (!loginForm.email || !loginForm.password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const profile = await loginResponder(loginForm.email, loginForm.password);
      if (!profile) throw new Error("Responder profile not found.");
      router.push("/responder/dashboard");
    } catch (err) {
      setError(err?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");

    if (!registerForm.name || !registerForm.email || !registerForm.password) {
      setError("Name, email, and password are required.");
      return;
    }

    if (!registerForm.role) {
      setError("Please choose a responder role.");
      return;
    }

    setLoading(true);
    try {
      await registerResponder(registerForm);
      router.push("/responder/dashboard");
    } catch (err) {
      setError(err?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 p-6">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] w-full max-w-5xl flex-col justify-center">
        <button
          onClick={() => router.push("/")}
          className="mb-6 inline-flex w-fit items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </button>

        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-xl shadow-red-950/10">
            <div className="mb-8 flex items-center gap-3">
              <div className="rounded-2xl bg-red-600 p-3">
                <Shield className="h-8 w-8" />
              </div>
              <div>
                <p className="text-sm font-semibold text-red-200">ResQ Agent</p>
                <h1 className="text-3xl font-bold">Responder Portal</h1>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-300">
              <p>
                Access the responder dashboard to review triage queues, accept
                assistance requests, and update your availability.
              </p>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="font-semibold text-white">Typed access only</p>
                <p className="mt-1 text-slate-400">
                  This portal now uses text fields and buttons instead of voice
                  input.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-xl shadow-slate-200/80 sm:p-6">
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold transition ${
                  mode === "login"
                    ? "bg-white text-red-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <LogIn className="h-4 w-4" />
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold transition ${
                  mode === "register"
                    ? "bg-white text-red-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Register
              </button>
            </div>

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Welcome back
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Sign in with your responder account.
                  </p>
                </div>

                <label className="block">
                  <span className="text-sm font-medium text-slate-600">
                    Email address
                  </span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={loginForm.email}
                    onChange={event => updateLogin("email", event.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                    placeholder="responder@email.com"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-slate-600">
                    Password
                  </span>
                  <div className="relative mt-1">
                    <input
                      type={showLoginPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={loginForm.password}
                      onChange={event => updateLogin("password", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-3 pr-12 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(prev => !prev)}
                      className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-700"
                      aria-label={showLoginPassword ? "Hide password" : "Show password"}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </label>

                {error && (
                  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 p-3 font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {loading ? (
                    <span className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      Login
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-5">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    Register as responder
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Create a profile for responder matching.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-medium text-slate-600">
                      Full name
                    </span>
                    <input
                      type="text"
                      autoComplete="name"
                      value={registerForm.name}
                      onChange={event => updateRegister("name", event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                      placeholder="Jordan Smith"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-slate-600">
                      Phone number
                    </span>
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={registerForm.phone}
                      onChange={event => updateRegister("phone", event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                      placeholder="+1 555 000 0000"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-slate-600">
                      Email address
                    </span>
                    <input
                      type="email"
                      autoComplete="email"
                      value={registerForm.email}
                      onChange={event => updateRegister("email", event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                      placeholder="responder@email.com"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-slate-600">
                      Password
                    </span>
                    <div className="relative mt-1">
                      <input
                        type={showRegisterPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={registerForm.password}
                        onChange={event => updateRegister("password", event.target.value)}
                        className="w-full rounded-xl border border-slate-200 p-3 pr-12 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                        placeholder="Create password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegisterPassword(prev => !prev)}
                        className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-700"
                        aria-label={showRegisterPassword ? "Hide password" : "Show password"}
                      >
                        {showRegisterPassword ? (
                          <EyeOff className="h-5 w-5" />
                        ) : (
                          <Eye className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-slate-600">
                      Organization
                    </span>
                    <input
                      type="text"
                      value={registerForm.organization}
                      onChange={event => updateRegister("organization", event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                      placeholder="Fire department, clinic, team"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm font-medium text-slate-600">
                      Experience
                    </span>
                    <select
                      value={registerForm.experience}
                      onChange={event => updateRegister("experience", event.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
                    >
                      <option value="">Select experience</option>
                      <option value="0-1">Less than 1 year</option>
                      <option value="1-3">1-3 years</option>
                      <option value="3-5">3-5 years</option>
                      <option value="5-10">5-10 years</option>
                      <option value="10+">10+ years</option>
                    </select>
                  </label>
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium text-slate-600">
                    Role
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {roles.map(role => (
                      <button
                        type="button"
                        key={role}
                        onClick={() => updateRegister("role", role)}
                        className={`rounded-xl border p-3 text-left text-sm transition ${
                          registerForm.role === role
                            ? "border-red-600 bg-red-600 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-red-200"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium text-slate-600">
                    Skills
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {skillOptions.map(skill => (
                      <button
                        type="button"
                        key={skill}
                        onClick={() => toggleSkill(skill)}
                        className={`rounded-xl border p-3 text-left text-sm transition ${
                          registerForm.skills.includes(skill)
                            ? "border-red-600 bg-red-50 text-red-700"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-red-200"
                        }`}
                      >
                        {skill}
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 p-3 font-bold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {loading ? (
                    <span className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Create Responder Account
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
