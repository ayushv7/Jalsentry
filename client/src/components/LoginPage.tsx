import React, { useState } from 'react';
import { api, setAuthSession } from '../services/api';
import { AuthUser } from '../types';
import {
  Droplet,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Wrench,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
  onContinueAsCitizen: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onContinueAsCitizen }) => {
  const [username, setUsername] = useState<string>('admin@jalsentry.gov.in');
  const [password, setPassword] = useState<string>('admin123');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setErrorMessage('Please enter both your registered username/email and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await api.login(username.trim(), password);
      onLoginSuccess(response.user);
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectDemoUser = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-8 animate-fade-in">
      <div className="w-full max-w-md">
        {/* Header branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#3157D5] text-white shadow-md mb-4">
            <Droplet className="w-6 h-6 fill-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191F]">
            JalSentry (जल प्रहरी)
          </h1>
          <p className="text-xs text-[#687080] mt-1">
            Community Water Quality Telemetry & Incident Accountability Platform
          </p>
          <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full bg-[#F1F3F7] text-[11px] font-mono text-[#687080]">
            <span>Smart India Hackathon 2026</span>
            <span>•</span>
            <span className="font-semibold text-[#3157D5]">PS 54</span>
          </div>
        </div>

        {/* Login Card */}
        <div className="surface-card rounded-3xl p-7 shadow-lg space-y-6">
          <div className="border-b border-[#E6E8ED]/50 pb-4">
            <h2 className="text-base font-bold text-[#17191F]">Sign In to Your Workspace</h2>
            <p className="text-xs text-[#687080] mt-0.5">
              Access the Command Center, Field Inspector FTK Lab, or Jal Sahayak Queue.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-[#FDE8E9] text-[#C53B42] text-xs flex items-start gap-2.5 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#17191F] mb-1.5">
                Username / Official Email
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="name@jalsentry.gov.in"
                  className="w-full bg-[#F8F9FB] rounded-xl px-3.5 py-2.5 pl-10 text-xs text-[#17191F] font-mono shadow-xs border-0 focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none focus:bg-white transition-all"
                />
                <Mail className="w-4 h-4 text-[#8C93A0] absolute left-3.5 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17191F] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F8F9FB] rounded-xl px-3.5 py-2.5 pl-10 pr-10 text-xs text-[#17191F] font-mono shadow-xs border-0 focus:ring-2 focus:ring-[#3157D5]/20 focus:outline-none focus:bg-white transition-all"
                />
                <Lock className="w-4 h-4 text-[#8C93A0] absolute left-3.5 top-3 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-2.5 text-[#8C93A0] hover:text-[#17191F] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#3157D5] hover:bg-[#2545B0] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm uppercase tracking-wider disabled:opacity-50"
            >
              {isLoading ? (
                <span>Authenticating Credentials...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Role Selectors */}
          <div className="border-t border-[#E6E8ED]/50 pt-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#687080]">
              <span className="font-semibold text-[#17191F] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#3157D5]" />
                One-Click SIH 2026 Demo Roles:
              </span>
              <span className="text-[10px] font-mono">Instant sign-in</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleSelectDemoUser('admin@jalsentry.gov.in', 'admin123')}
                className="p-2.5 rounded-xl bg-[#F8F9FB] hover:bg-[#F1F3F7] text-left flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#EBF7F2] text-[#16845B] flex items-center justify-center">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#17191F]">District Authority (Admin)</p>
                    <p className="text-[10px] text-[#687080]">Er. Rajesh Sharma • Command Center</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-semibold text-[#3157D5]">Select</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectDemoUser('inspector@jalsentry.gov.in', 'inspector123')}
                className="p-2.5 rounded-xl bg-[#F8F9FB] hover:bg-[#F1F3F7] text-left flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#F4F6FC] text-[#3157D5] flex items-center justify-center">
                    <UserCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#17191F]">Field Inspector (FTK Certified)</p>
                    <p className="text-[10px] text-[#687080]">Sunita Meena (FW-102) • Inspection Lab</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-semibold text-[#3157D5]">Select</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectDemoUser('worker@jalsentry.gov.in', 'worker123')}
                className="p-2.5 rounded-xl bg-[#F8F9FB] hover:bg-[#F1F3F7] text-left flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#FEF7EC] text-[#B7791F] flex items-center justify-center">
                    <Wrench className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#17191F]">Jal Sahayak Field Technician</p>
                    <p className="text-[10px] text-[#687080]">Ramesh Kumar (FW-101) • Work Orders</p>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-semibold text-[#3157D5]">Select</span>
              </button>
            </div>
          </div>

          {/* Public Citizen Pass-through */}
          <div className="border-t border-[#E6E8ED]/50 pt-4 text-center">
            <button
              type="button"
              onClick={onContinueAsCitizen}
              className="text-xs text-[#3157D5] hover:underline font-semibold"
            >
              Continue to Public Citizen Reporting & Tracking (No Sign-In Required) →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

