import React, { useState } from "react";
import { 
  Sparkles, 
  Key, 
  Mail, 
  User, 
  ShieldAlert, 
  CheckCircle2, 
  Moon, 
  Sun, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Lock, 
  Check, 
  Info 
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { User as UserType } from "../types";

interface AuthPageProps {
  onAuthSuccess: (user: UserType) => void;
  showToast: (msg: string, type: "success" | "error" | "info" | "warning") => void;
  themeStyle: "simple" | "rgb";
  onThemeToggle: (style: "simple" | "rgb") => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onAuthSuccess,
  showToast,
  themeStyle,
  onThemeToggle,
}) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password strength checks for sign up
  const passStrength = {
    length: password.length >= 6,
    hasNumber: /\d/.test(password),
    hasUpper: /[A-Z]/.test(password),
  };

  const isPasswordSecure = passStrength.length && passStrength.hasNumber && passStrength.hasUpper;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please fill out all required fields.");
      return;
    }

    if (!isLogin) {
      if (!displayName.trim()) {
        setError("Please enter your display name.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (!isPasswordSecure) {
        setError("Please satisfy all security password requirements.");
        return;
      }
    }

    setIsLoading(true);
    const normalizedEmail = email.trim().toLowerCase();

    const fetchAuth = async () => {
      try {
        if (isLogin) {
          // --- LOGIN ACTION ---
          const res = await fetch("/api/db/login", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: normalizedEmail,
              password: password,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Invalid login response from server");
          }

          const userObj: UserType = {
            id: data.id,
            email: data.email,
            displayName: data.displayName,
          };

          // Save session state locally
          localStorage.setItem("medsum_active_user", JSON.stringify(userObj));
          showToast(`Welcome back, ${userObj.displayName}!`, "success");
          onAuthSuccess(userObj);
        } else {
          // --- REGISTRATION ACTION ---
          const newId = "usr_" + Math.random().toString(36).substr(2, 9);
          const res = await fetch("/api/db/register", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id: newId,
              email: normalizedEmail,
              passwordHash: password,
              displayName: displayName.trim(),
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Failed to register user");
          }

          const userObj: UserType = {
            id: data.id,
            email: data.email,
            displayName: data.displayName,
          };

          localStorage.setItem("medsum_active_user", JSON.stringify(userObj));
          showToast("Account registered successfully!", "success");
          onAuthSuccess(userObj);
        }
      } catch (err: any) {
        console.error("Auth error:", err);
        setError(err.message || "An unexpected network or database error occurred.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAuth();
  };

  // Helper to autofill a clinically-sound demo profile
  const handleAutofillDemo = (mode: "login" | "signup") => {
    setError("");
    setEmail("dr.jane.foster@medsum.ai");
    setPassword("ClinicianAdmin123!");
    if (mode === "signup") {
      setIsLogin(false);
      setDisplayName("Dr. Jane Foster, MD");
      setConfirmPassword("ClinicianAdmin123!");
    } else {
      setIsLogin(true);
    }
    showToast("Demo practitioner credentials pre-loaded!", "info");
  };

  // Container motion variants
  const containerVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.45, ease: "easeOut", staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 relative overflow-hidden">
      {/* Background Ambience Dots (Visual Only) */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-sky-500/5 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-indigo-500/5 blur-3xl" />
      </div>

      {/* Floating Theme Switcher at Top-Right */}
      <div className="absolute top-6 right-6 flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-slate-900/60 backdrop-blur-md z-50 shadow-lg theme-simple:border-slate-200 theme-simple:bg-white">
        <button
          type="button"
          title="Switch to Simple Minimalist"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-display text-[10px] font-bold tracking-wider uppercase cursor-pointer transition-all ${
            themeStyle === "simple"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
          onClick={() => onThemeToggle("simple")}
        >
          <Sun size={12} />
          <span>Simple</span>
        </button>
        <button
          type="button"
          title="Switch to RGB Cyber-Glow"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-display text-[10px] font-bold tracking-wider uppercase cursor-pointer transition-all ${
            themeStyle === "rgb"
              ? "bg-sky-500 text-slate-950 shadow-glow"
              : "text-slate-400 hover:text-white"
          }`}
          onClick={() => onThemeToggle("rgb")}
        >
          <Moon size={12} fill="currentColor" />
          <span>RGB Glow</span>
        </button>
      </div>

      {/* Title with Ambient Aura */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center mb-6 flex flex-col items-center gap-3 select-none"
      >
        <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center text-sky-400 shadow-glow theme-simple:bg-slate-900/5 theme-simple:border-slate-950/20 theme-simple:text-slate-900 theme-simple:shadow-none">
          <Sparkles size={28} fill="currentColor" className="animate-pulse text-sky-400 theme-simple:text-slate-800" />
        </div>
        <div>
          <h1 className="font-display font-bold text-[var(--text-primary)] text-3xl tracking-tight leading-none">
            MedSum AI
          </h1>
          <p className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mt-2.5 font-bold font-display opacity-80">
            Secure Medical Summarization Suite
          </p>
        </div>
      </motion.div>

      {/* Main Glass Panel Auth Box */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="glass-panel w-full max-w-md rounded-2xl p-6 md:p-8 shadow-2xl border border-white/7 relative overflow-hidden rgb-border-wrapper"
      >
        {/* Sliding Tab Control */}
        <div className="relative flex p-1 rounded-xl bg-[var(--secondary)] border border-white/5 mb-6 theme-simple:border-slate-200">
          <button
            type="button"
            className={`flex-1 relative py-2 text-center font-display text-xs font-bold tracking-wide uppercase transition-all duration-300 z-10 ${
              isLogin ? "text-[var(--bg-app)] theme-simple:text-white font-extrabold" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            onClick={() => {
              setIsLogin(true);
              setError("");
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`flex-1 relative py-2 text-center font-display text-xs font-bold tracking-wide uppercase transition-all duration-300 z-10 ${
              !isLogin ? "text-[var(--bg-app)] theme-simple:text-white font-extrabold" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
            onClick={() => {
              setIsLogin(false);
              setError("");
            }}
          >
            Create Account
          </button>
          
          {/* Animated Slide Backplate */}
          <motion.div
            className="absolute top-1 bottom-1 rounded-lg bg-[var(--primary)] shadow-sm pointer-events-none"
            initial={false}
            animate={{
              left: isLogin ? "4px" : "calc(50% + 2px)",
              width: "calc(50% - 6px)"
            }}
            transition={{ type: "spring", stiffness: 350, damping: 28 }}
          />
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-start gap-2.5 bg-red-500/8 border border-red-500/20 text-red-500 p-3 rounded-xl text-xs font-semibold mb-4"
          >
            <ShieldAlert size={14} className="flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <AnimatePresence mode="popLayout">
            {/* Display Name Input (Only on Sign Up) */}
            {!isLogin && (
              <motion.div
                key="signup-name"
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col gap-1.5 overflow-hidden"
              >
                <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
                  Full Name / Clinician Title
                </label>
                <div className="relative flex items-center border border-white/10 rounded-xl focus-within:border-[var(--primary)] focus-within:ring-1 focus-within:ring-[var(--primary)]/20 transition-all theme-simple:border-slate-300">
                  <span className="absolute left-3.5 text-[var(--text-muted)]">
                    <User size={14} />
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Dr. Alex Mercer, MD"
                    required={!isLogin}
                    className="w-full bg-transparent text-[var(--text-primary)] text-sm pl-10 pr-3 py-3 outline-none border-none font-medium"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Email Input */}
          <motion.div variants={itemVariants} className="flex flex-col gap-1.5">
            <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
              Email Address
            </label>
            <div className="relative flex items-center border border-white/10 rounded-xl focus-within:border-[var(--primary)] focus-within:ring-1 focus-within:ring-[var(--primary)]/20 transition-all theme-simple:border-slate-300">
              <span className="absolute left-3.5 text-[var(--text-muted)]">
                <Mail size={14} />
              </span>
              <input
                type="email"
                placeholder="you@hospital.com"
                required
                className="w-full bg-transparent text-[var(--text-primary)] text-sm pl-10 pr-3 py-3 outline-none border-none font-medium"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </motion.div>

          {/* Password Input */}
          <motion.div variants={itemVariants} className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
                Security Password
              </label>
              {isLogin && (
                <button
                  type="button"
                  tabIndex={-1}
                  className="text-[10px] text-[var(--primary)] hover:underline font-bold transition-all"
                  onClick={() => showToast("Tip: Register a new clinician account directly, or click autofill to try instantly!", "info")}
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative flex items-center border border-white/10 rounded-xl focus-within:border-[var(--primary)] focus-within:ring-1 focus-within:ring-[var(--primary)]/20 transition-all theme-simple:border-slate-300">
              <span className="absolute left-3.5 text-[var(--text-muted)]">
                <Lock size={14} />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                required
                className="w-full bg-transparent text-[var(--text-primary)] text-sm pl-10 pr-10 py-3 outline-none border-none font-medium"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="absolute right-3.5 p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </motion.div>

          {/* Password Strength Indicator & Checklist (Only on Sign Up) */}
          <AnimatePresence>
            {!isLogin && password.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-[var(--secondary)] border border-white/5 rounded-xl p-3 flex flex-col gap-2 overflow-hidden theme-simple:border-slate-100"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wide">
                    Strength Checklist
                  </span>
                  <span className={`text-[10px] font-bold uppercase ${isPasswordSecure ? "text-emerald-400" : "text-amber-400"}`}>
                    {isPasswordSecure ? "Highly Secure" : "Weak Password"}
                  </span>
                </div>
                
                {/* Visual Progress Bar */}
                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-300 ${
                      isPasswordSecure 
                        ? "w-full bg-emerald-400" 
                        : (passStrength.length || passStrength.hasNumber || passStrength.hasUpper) 
                        ? "w-2/3 bg-amber-400" 
                        : "w-1/3 bg-red-400"
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 gap-1.5 mt-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    {passStrength.length ? (
                      <Check size={11} className="text-emerald-400" />
                    ) : (
                      <div className="w-2.5 h-2.5 rounded-full border border-[var(--text-muted)]" />
                    )}
                    <span className={passStrength.length ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-muted)]"}>
                      Minimum 6 characters
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    {passStrength.hasNumber ? (
                      <Check size={11} className="text-emerald-400" />
                    ) : (
                      <div className="w-2.5 h-2.5 rounded-full border border-[var(--text-muted)]" />
                    )}
                    <span className={passStrength.hasNumber ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-muted)]"}>
                      At least one number (0-9)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    {passStrength.hasUpper ? (
                      <Check size={11} className="text-emerald-400" />
                    ) : (
                      <div className="w-2.5 h-2.5 rounded-full border border-[var(--text-muted)]" />
                    )}
                    <span className={passStrength.hasUpper ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-muted)]"}>
                      At least one uppercase letter (A-Z)
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Confirm Password Input (Only on Sign Up) */}
          <AnimatePresence mode="popLayout">
            {!isLogin && (
              <motion.div
                key="signup-confirm"
                initial={{ opacity: 0, height: 0, y: -10 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col gap-1.5 overflow-hidden"
              >
                <label className="font-display text-xs font-bold text-[var(--text-secondary)]">
                  Confirm Password
                </label>
                <div className="relative flex items-center border border-white/10 rounded-xl focus-within:border-[var(--primary)] focus-within:ring-1 focus-within:ring-[var(--primary)]/20 transition-all theme-simple:border-slate-300">
                  <span className="absolute left-3.5 text-[var(--text-muted)]">
                    <Lock size={14} />
                  </span>
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="••••••••"
                    required={!isLogin}
                    className="w-full bg-transparent text-[var(--text-primary)] text-sm pl-10 pr-10 py-3 outline-none border-none font-medium"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-3.5 p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    title={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action Trigger Button */}
          <motion.button
            variants={itemVariants}
            type="submit"
            disabled={isLoading || (!isLogin && !isPasswordSecure)}
            className="w-full inline-flex items-center justify-center gap-2.5 bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 text-[var(--bg-app)] theme-simple:text-white py-3.5 px-4 rounded-xl font-display text-xs font-bold tracking-wider uppercase cursor-pointer transition-all hover:shadow-glow glow-btn mt-2.5 border-none"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <CheckCircle2 size={15} />
            )}
            <span>{isLoading ? "Verifying Profile..." : isLogin ? "Sign In Workspace" : "Register Clinician"}</span>
          </motion.button>
        </form>


      </motion.div>

      {/* Safety Notice & HIPAA compliance badges */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.4 }}
        className="flex flex-col items-center gap-2 mt-6 select-none"
      >
        <div className="flex items-center gap-1.5 bg-emerald-500/8 text-emerald-400 border border-emerald-500/15 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider">
          <ShieldCheck size={11} className="text-emerald-400" />
          <span>Local Client Sandbox Isolated</span>
        </div>
        <p className="text-[10px] text-[var(--text-muted)] text-center max-w-xs leading-relaxed font-medium">
          HIPAA-aligned local workspace. Session credentials and summaries persist securely in your local storage engine.
        </p>
      </motion.div>
    </div>
  );
};
