import React, { useState } from 'react';
import {
  X,
  Lock,
  UserCheck,
  AlertCircle,
  KeyRound,
  ShieldAlert,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
} from 'lucide-react';
import { authApi, clearAuthToken, setAuthToken } from '../services/api';

interface ManagerLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: {
    id?: string;
    name: string;
    email: string;
    role: string;
    phone?: string;
    department?: string;
    profilePhoto?: string;
    permissions?: string[];
    dashboardUrl?: string;
  }) => void;
}

export const ManagerLoginModal: React.FC<ManagerLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Mandatory / Direct Password Change state
  const [isPasswordChangeStep, setIsPasswordChangeStep] = useState(false);
  const [pendingUser, setPendingUser] = useState<any>(null);
  const [changeEmail, setChangeEmail] = useState('');
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changeSuccessMessage, setChangeSuccessMessage] = useState<string | null>(null);
  const [isForgotPasswordStep, setIsForgotPasswordStep] = useState(false);

  // Two-Step Email OTP Verification state
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpMaskedEmail, setOtpMaskedEmail] = useState('');
  const [otpNotice, setOtpNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isPasswordChangeStep) {
      // Clear temporary auth token so user cannot sign in without changing default password
      clearAuthToken();
    }
    setIsPasswordChangeStep(false);
    setIsForgotPasswordStep(false);
    setIsOtpStep(false);
    setOtpCode('');
    setOtpMaskedEmail('');
    setOtpNotice(null);
    setPendingUser(null);
    setChangeSuccessMessage(null);
    setError('');
    onClose();
  };

  const completeAuthenticatedSignIn = (user: any) => {
    // Enforce mandatory password change if required by database
    if (user.passwordChangeRequired) {
      setPendingUser(user);
      setChangeEmail(user.email);
      setCurrentPasswordInput(password.trim());
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setError('');
      setIsOtpStep(false);
      setIsPasswordChangeStep(true);
      setLoading(false);
      return; // Strictly stop here: no sign in without confirming new password!
    }

    try {
      localStorage.setItem('ubumwe_manager_session', 'true');
      localStorage.setItem('ubumwe_manager_name', user.name);
      localStorage.setItem('ubumwe_user_role', user.role);
      localStorage.setItem('ubumwe_auth_user', JSON.stringify(user));
    } catch {}

    onLoginSuccess({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      department: user.department,
      profilePhoto: user.profilePhoto,
      permissions: user.permissions,
      dashboardUrl: user.dashboardUrl,
    });
    setIsOtpStep(false);
    setOtpCode('');
    setLoading(false);
    onClose();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    setError('');
    setOtpNotice(null);
    setLoading(true);

    // Step 1: Verify email + password and send 6-digit OTP via Email
    try {
      const otpRes = await authApi.requestLoginOtp({
        email: cleanEmail,
        password: cleanPassword,
      });

      if (otpRes?.otpRequired) {
        setOtpMaskedEmail(otpRes.maskedEmail || cleanEmail);
        setOtpCode('');
        setOtpNotice(`A 6-digit verification code has been sent to ${otpRes.maskedEmail || cleanEmail}.`);
        setIsOtpStep(true);
        setLoading(false);
        return;
      }
    } catch (apiErr: any) {
      console.warn('Backend authentication response:', apiErr.message);

      if (apiErr.status === 401 || apiErr.status === 403) {
        setError(apiErr.message || 'Invalid email or password.');
      } else {
        setError(
          apiErr?.message ||
            'Authentication service is currently unreachable. Please ensure the Ubumwe SACCO backend server is running and try again.'
        );
      }
      setLoading(false);
    }
  };

  const handleOtpVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otpCode.replace(/\s+/g, '').trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setError('');
    setOtpNotice(null);
    setLoading(true);

    try {
      const data = await authApi.verifyLoginOtp({
        email: cleanEmail,
        otp: cleanOtp,
      });

      if (data?.user) {
        completeAuthenticatedSignIn(data.user);
        return;
      }
      setError('Unable to verify login code. Please try again.');
      setLoading(false);
    } catch (apiErr: any) {
      setError(apiErr?.message || 'Invalid or expired verification code.');
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    if (!cleanEmail || !cleanPassword) return;

    setError('');
    setOtpNotice(null);
    setLoading(true);
    try {
      const otpRes = await authApi.requestLoginOtp({
        email: cleanEmail,
        password: cleanPassword,
      });
      setOtpMaskedEmail(otpRes?.maskedEmail || cleanEmail);
      setOtpCode('');
      setOtpNotice(`A new 6-digit verification code has been sent to ${otpRes?.maskedEmail || cleanEmail}.`);
    } catch (apiErr: any) {
      setError(apiErr?.message || 'Failed to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanCurrent = currentPasswordInput.trim();
    const cleanNew = newPasswordInput.trim();
    const cleanConfirm = confirmPasswordInput.trim();

    // Password must be at least 8 characters and include uppercase, lowercase, number, and special character
    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-={}|\[\]:";'<>?,.\/]).{8,}$/;
    if (!passwordPattern.test(cleanNew)) {
      setError('Password must be at least 8 characters and include uppercase, lowercase, number, and special character.');
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setError('New password and confirmation password do not match.');
      return;
    }
    if (cleanNew === cleanCurrent) {
      setError('New password must be different from your temporary default password.');
      return;
    }

    setLoading(true);

    try {
      // If user came via direct button without prior login call, authenticate first
      if (!pendingUser) {
        const loginRes = await authApi.login({
          email: changeEmail.trim().toLowerCase(),
          password: cleanCurrent,
        });
        setPendingUser(loginRes.user);
      }

      const res = await authApi.changePassword({
        currentPassword: cleanCurrent,
        newPassword: cleanNew,
      });

      if (res.success) {
        // Store the fresh JWT returned by the backend (old token is invalid after passwordChangedAt changes)
        if (res.accessToken) {
          setAuthToken(res.accessToken);
        }

        setChangeSuccessMessage('Default password successfully updated! Authorizing login session...');

        setTimeout(() => {
          const userObj = pendingUser || res.data?.user;
          try {
            localStorage.setItem('ubumwe_manager_session', 'true');
            localStorage.setItem('ubumwe_manager_name', userObj?.name || 'Staff User');
            localStorage.setItem('ubumwe_user_role', userObj?.role || 'ADMIN');
            localStorage.setItem(
              'ubumwe_auth_user',
              JSON.stringify({ ...(userObj || {}), passwordChangeRequired: false })
            );
          } catch {}

          onLoginSuccess({
            name: userObj?.name || 'Staff User',
            email: userObj?.email || changeEmail,
            role: userObj?.role || 'ADMIN',
            permissions: userObj?.permissions,
            dashboardUrl: userObj?.dashboardUrl,
          });

          setLoading(false);
          setIsPasswordChangeStep(false);
          onClose();
        }, 1200);
      }
    } catch (err: any) {
      setError(
        err?.message ||
          'Failed to update password. Please verify your current password and ensure the backend server is reachable.'
      );
      setLoading(false);
    }
  };

  const openDirectPasswordChange = () => {
    setError('');
    setChangeSuccessMessage(null);
    setChangeEmail(email.trim().toLowerCase());
    setCurrentPasswordInput(password.trim());
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setIsPasswordChangeStep(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 relative shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-auto">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ========================================================================= */}
        {/* VIEW 0: FORGOT PASSWORD RECOVERY SUPPORT                                 */}
        {/* ========================================================================= */}
        {isForgotPasswordStep ? (
          <div>
            <div className="text-center pt-1 pb-3">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-red-100 text-red-700 mb-2 shadow-xs border border-red-200">
                <KeyRound className="w-6 h-6 text-red-600" />
              </div>
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold tracking-wide uppercase mb-1">
                Password Recovery &amp; Support
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Forgot Your Password?
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                For security reasons, SACCO staff passwords must be reset directly by the IT Administrator or Management Desk.
              </p>
            </div>

            <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs my-3">
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-semibold text-slate-600">IT Helpdesk Email:</span>
                <a href="mailto:ubumwesaccogakenke@gmail.com" className="text-emerald-700 font-bold hover:underline flex items-center gap-1">
                  <Mail className="w-3 h-3" /> ubumwesaccogakenke@gmail.com
                </a>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-semibold text-slate-600">Direct Support Line:</span>
                <a href="tel:+250788563568" className="text-emerald-700 font-bold hover:underline flex items-center gap-1">
                  <Phone className="w-3 h-3" /> +250 788 563 568
                </a>
              </div>
              <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-200">
                Location: UBUMWE SACCO Headquarters, Gakenke District, Northern Province.
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setIsForgotPasswordStep(false);
                  openDirectPasswordChange();
                }}
                className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>I Have a Temporary Password &mdash; Change It Now</span>
              </button>

              <button
                type="button"
                onClick={() => setIsForgotPasswordStep(false)}
                className="w-full py-1.5 text-center text-xs text-slate-500 hover:text-slate-800 cursor-pointer font-medium"
              >
                Return to SIGN IN
              </button>
            </div>
          </div>
        ) : isPasswordChangeStep ? (
          <div>
            <div className="text-center pt-1 pb-3">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 mb-2 shadow-xs border border-amber-200">
                <ShieldAlert className="w-6 h-6 text-amber-700" />
              </div>
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold tracking-wide uppercase mb-1">
                Mandatory First-Time Security Setup
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
                Change Default Password Before Login
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                {pendingUser ? (
                  <>
                    Account for <strong className="text-slate-800">{pendingUser.name}</strong> ({pendingUser.email}) requires establishing a permanent password before accessing the system.
                  </>
                ) : (
                  'Please update your default temporary credentials to establish authorized access.'
                )}
              </p>
            </div>

            {changeSuccessMessage && (
              <div className="mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{changeSuccessMessage}</span>
              </div>
            )}

            {error && (
              <div className="mb-3 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChangeSubmit} className="space-y-3">
              {!pendingUser && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Staff Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={changeEmail}
                    onChange={(e) => setChangeEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    placeholder="staff@ubumwesacco.rw"
                  />
                </div>
              )}

              {/* Current Default Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Current / Default Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-0.5"
                  >
                    {showCurrentPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showCurrentPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                    placeholder="Enter current default password"
                  />
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* New Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    New Permanent Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-0.5"
                  >
                    {showNewPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showNewPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                    placeholder="Minimum 8 characters"
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Confirm New Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-0.5"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showConfirmPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs focus:ring-2 focus:outline-none font-mono ${
                      confirmPasswordInput && confirmPasswordInput !== newPasswordInput
                        ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/30'
                        : 'border-slate-300 focus:ring-amber-500'
                    }`}
                    placeholder="Repeat new permanent password"
                  />
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
                {confirmPasswordInput && confirmPasswordInput !== newPasswordInput && (
                  <p className="text-[10px] text-rose-600 mt-1">Passwords do not match.</p>
                )}
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={loading || Boolean(confirmPasswordInput && confirmPasswordInput !== newPasswordInput)}
                  className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-emerald-700 hover:from-amber-700 hover:to-emerald-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving Permanent Password...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm New Password &amp; Sign In</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearAuthToken();
                    setIsPasswordChangeStep(false);
                    setPendingUser(null);
                    setError('');
                  }}
                  className="w-full py-1.5 text-center text-xs text-slate-500 hover:text-slate-800 cursor-pointer font-medium"
                >
                  Cancel &amp; Return to Sign In
                </button>
              </div>
            </form>
          </div>
        ) : isOtpStep ? (
          /* ========================================================================= */
          /* VIEW 1.5: EMAIL OTP VERIFICATION                                         */
          /* ========================================================================= */
          <div>
            <div className="text-center pt-1 pb-3">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 mb-2 shadow-xs border border-emerald-200">
                <Mail className="w-6 h-6 text-emerald-700" />
              </div>
              <div className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold tracking-wide uppercase mb-1">
                Email OTP Verification
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
                Enter Verification Code
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                We sent a 6-digit one-time passcode to{' '}
                <strong className="text-slate-800">{otpMaskedEmail || email}</strong>.
              </p>
            </div>

            {otpNotice && (
              <div className="mb-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                <span>{otpNotice}</span>
              </div>
            )}

            {error && (
              <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleOtpVerifySubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  6-Digit Email OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-center text-lg font-black tracking-[0.5em] text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                  placeholder="000000"
                />
                <p className="text-[10px] text-slate-400 mt-1 text-center">
                  Valid for 10 minutes. Check Spam/Junk if not in Inbox.
                </p>
              </div>

              <div className="pt-1 space-y-2">
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{loading ? 'Verifying Code...' : 'Verify & Sign In'}</span>
                </button>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleResendOtp}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Resend Code
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setIsOtpStep(false);
                      setOtpCode('');
                      setOtpNotice(null);
                      setError('');
                    }}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          /* ========================================================================= */
          /* VIEW 2: NORMAL SIGN IN                                                   */
          /* ========================================================================= */
          <div>
            <div className="text-center pt-1 pb-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 mb-2 shadow-xs">
                <Lock className="w-5 h-5 text-emerald-700" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 tracking-tight leading-tight">
                Staff &amp; Board Login
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                UBUMWE SACCO GAKENKE Management &amp; Board Portal
              </p>
            </div>

            {error && (
              <div className="mb-3 p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Standard Sign In Form */}
            <form onSubmit={handleLogin} className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Staff Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
                  placeholder="staff@ubumwesacco.rw"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Passcode / Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                    placeholder="Enter your password"
                  />
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div className="pt-1 space-y-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                >
                  {loading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>SIGN IN</span>
                    </>
                  )}
                </button>

                {/* Forgot password button */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsForgotPasswordStep(true)}
                    className="w-full py-2.5 px-3 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800 border border-red-200 hover:border-red-300 rounded-xl text-xs font-bold shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-red-600" />
                    <span>FORGOT PASSWORD? (Recover Account)</span>
                    <ArrowRight className="w-3.5 h-3.5 text-red-600" />
                  </button>
                  <p className="text-[11px] text-slate-500 text-center">
                    Have a temporary/default password?{' '}
                    <button
                      type="button"
                      onClick={openDirectPasswordChange}
                      className="text-emerald-700 hover:underline font-bold cursor-pointer"
                    >
                      Change Default Password
                    </button>
                  </p>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
