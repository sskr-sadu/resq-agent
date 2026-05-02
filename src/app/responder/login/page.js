"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, LogIn, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function ResponderLogin() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");

    if (!form.email || !form.password) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);

    try {
      /* =========================
         🔐 Supabase Auth Login
      ========================= */
      const { data, error: authError } =
        await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password,
        });

      if (authError) {
        throw new Error(authError.message);
      }

      const user = data.user;

      /* =========================
         🔎 Fetch Responder Profile
      ========================= */
      const { data: responder, error: dbError } =
        await supabase
          .from("responders")
          .select("*")
          .eq("id", user.id)
          .single();

      if (dbError || !responder) {
        throw new Error("Responder profile not found.");
      }

      /* =========================
         🔄 Set Status to FREE
      ========================= */
      await supabase
        .from("responders")
        .update({ status: "free" })
        .eq("id", responder.id);

      /* =========================
         🚀 Redirect
      ========================= */
      router.push("/responder/dashboard");

    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-100 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">

        <div className="flex items-center gap-2 mb-8">
          <div className="bg-red-600 rounded-full p-2">
            <Shield className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-gray-800 text-lg">ResQ Responder</span>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h2 className="font-bold text-gray-800 text-2xl mb-1">Responder Login</h2>
          <p className="text-gray-400 text-sm mb-6">Access your emergency response dashboard</p>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-600 block mb-1">Email Address</label>
              <input
                type="email"
                placeholder="john@email.com"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-600 block mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl p-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500 pr-12"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-gray-400"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-red-500 text-sm bg-red-50 p-3 rounded-xl">{error}</p>
            )}

            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-red-600 hover:bg-red-700 text-white rounded-xl p-3 font-bold flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <><LogIn className="w-4 h-4" /> Login</>
              )}
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Not registered yet?{" "}
              <button
                onClick={() => router.push("/responder/register")}
                className="text-red-600 font-medium"
              >
                Register here
              </button>
            </p>
          </div>
        </div>

        <button
          onClick={() => router.push("/responder")}
          className="mt-6 w-full text-center text-gray-400 text-sm"
        >
          ← Back
        </button>

      </div>
    </div>
  );
}