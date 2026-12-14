import { useEffect, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  LogIn,
  User,
  UserPlus,
  X
} from 'lucide-react';
import type {
  LoginPartnerInput,
  PartnerProfile,
  RegisterPartnerInput
} from '../types/auth';
import { blurActiveElement } from '../utils/domHelpers';
import { LineGuideModal } from './LineGuideModal';

export type AuthTab = 'register' | 'login';

interface AuthModalProps {
  initialTab: AuthTab;
  promptNotice?: string;
  isContainedInFrame: boolean;
  onRegister: (input: RegisterPartnerInput) => Promise<PartnerProfile>;
  onLogin: (input: LoginPartnerInput) => Promise<PartnerProfile>;
  onSuccess: (profile: PartnerProfile, mode: AuthTab) => void;
  onContinueAsGuest?: () => void;
  onClose: () => void;
}

export function AuthModal({
  initialTab,
  promptNotice,
  isContainedInFrame,
  onRegister,
  onLogin,
  onSuccess,
  onContinueAsGuest,
  onClose
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const [showLineGuide, setShowLineGuide] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [registerForm, setRegisterForm] = useState<RegisterPartnerInput>({
    name: '',
    partnerId: '',
    inviteCode: '',
    password: '',
    confirmPassword: '',
    lineUrl: ''
  });

  const [loginForm, setLoginForm] = useState<LoginPartnerInput>({
    partnerId: '',
    password: ''
  });

  useEffect(() => {
    return () => {
      blurActiveElement();
    };
  }, []);

  const handleSwitchTab = (tab: AuthTab) => {
    blurActiveElement();
    setActiveTab(tab);
    setErrorMessage('');
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    blurActiveElement();
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const profile = await onRegister(registerForm);
      blurActiveElement();
      onSuccess(profile, 'register');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : '註冊失敗，請確認欄位資料'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    blurActiveElement();
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const profile = await onLogin(loginForm);
      blurActiveElement();
      onSuccess(profile, 'login');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : '登入失敗，請確認帳號與密碼'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDismiss = () => {
    blurActiveElement();
    if (onContinueAsGuest) {
      onContinueAsGuest();
      return;
    }
    onClose();
  };

  return (
    <>
      <div
        onClick={handleDismiss}
        className={`${
          isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
        } z-[88] bg-slate-950/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5 sm:p-4`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md max-h-[92dvh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
        >
          {/* 頂部標題 */}
          <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-sm font-black">夥伴帳號登入 / 註冊</span>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="關閉帳號視窗"
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3.5 text-xs">
            {promptNotice && (
              <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-sky-800 font-bold">
                {promptNotice}
              </div>
            )}

            {/* 註冊 / 登入頁籤 */}
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => handleSwitchTab('register')}
                className={`min-h-[36px] rounded-lg font-black flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'register'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>夥伴註冊</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('login')}
                className={`min-h-[36px] rounded-lg font-black flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'login'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>夥伴登入</span>
              </button>
            </div>

            {errorMessage && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-red-700 font-bold">
                {errorMessage}
              </div>
            )}

            {activeTab === 'register' ? (
              <form
                id="auth-register-form"
                onSubmit={handleRegisterSubmit}
                className="space-y-3"
              >
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-bold text-amber-900">
                  僅限團隊夥伴註冊，請向推薦夥伴索取「團隊邀請碼」後方可完成申請。
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    團隊邀請碼 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="inviteCode"
                    autoComplete="off"
                    required
                    value={registerForm.inviteCode}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        inviteCode: e.target.value
                      })
                    }
                    placeholder="請輸入團隊邀請碼"
                    className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white uppercase tracking-wider"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      姓名 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="partnerName"
                      autoComplete="name"
                      required
                      value={registerForm.name}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          name: e.target.value
                        })
                      }
                      placeholder="請輸入姓名"
                      className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      夥伴編號（當帳號）<span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="registerPartnerId"
                      autoComplete="off"
                      required
                      value={registerForm.partnerId}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          partnerId: e.target.value
                        })
                      }
                      placeholder="例：TW102488"
                      className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white uppercase"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-bold text-amber-900">
                  僅限團隊夥伴註冊，請向推薦夥伴索取「團隊邀請碼」後方可完成申請。
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    團隊邀請碼 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="inviteCode"
                    autoComplete="off"
                    required
                    value={registerForm.inviteCode}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        inviteCode: e.target.value
                      })
                    }
                    placeholder="請輸入團隊邀請碼"
                    className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white uppercase tracking-wider"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      密碼 <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="newPassword"
                        autoComplete="new-password"
                        required
                        minLength={6}
                        value={registerForm.password}
                        onChange={(e) =>
                          setRegisterForm({
                            ...registerForm,
                            password: e.target.value
                          })
                        }
                        placeholder="至少 6 碼"
                        className="w-full min-h-[38px] border border-slate-300 rounded-xl pl-3 pr-9 py-1.5 font-bold bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      確認密碼 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="confirmNewPassword"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={registerForm.confirmPassword}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          confirmPassword: e.target.value
                        })
                      }
                      placeholder="再次輸入密碼"
                      className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="font-bold text-slate-700">
                      LINE 加好友連結
                      <span className="ml-1 text-[11px] font-normal text-slate-400">
                        （非必填）
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowLineGuide(true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold transition"
                    >
                      <HelpCircle className="w-3 h-3" />
                      <span>如何取得連結？</span>
                    </button>
                  </div>
                  <input
                    type="url"
                    name="lineUrl"
                    autoComplete="off"
                    value={registerForm.lineUrl}
                    onChange={(e) =>
                      setRegisterForm({
                        ...registerForm,
                        lineUrl: e.target.value
                      })
                    }
                    placeholder="https://line.me/ti/p/..."
                    className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white"
                  />
                </div>

              </form>
            ) : (
              <form
                id="auth-login-form"
                onSubmit={handleLoginSubmit}
                className="space-y-3"
              >
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    夥伴編號（帳號）
                  </label>
                  <input
                    type="text"
                    name="username"
                    autoComplete="username"
                    required
                    value={loginForm.partnerId}
                    onChange={(e) =>
                      setLoginForm({
                        ...loginForm,
                        partnerId: e.target.value
                      })
                    }
                    placeholder="請輸入您的夥伴編號"
                    className="w-full min-h-[38px] border border-slate-300 rounded-xl px-3 py-1.5 font-bold bg-white uppercase"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    密碼
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      required
                      value={loginForm.password}
                      onChange={(e) =>
                        setLoginForm({
                          ...loginForm,
                          password: e.target.value
                        })
                      }
                      placeholder="請輸入密碼"
                      className="w-full min-h-[38px] border border-slate-300 rounded-xl pl-3 pr-9 py-1.5 font-bold bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

              </form>
            )}
          </div>

          <div className="shrink-0 px-4 py-2.5 border-t border-slate-100 bg-white space-y-2 text-xs">
            <div className="flex gap-2">
              <button
                type="submit"
                form={
                  activeTab === 'register'
                    ? 'auth-register-form'
                    : 'auth-login-form'
                }
                disabled={isSubmitting}
                className={`flex-1 min-h-[40px] rounded-xl disabled:opacity-60 text-white font-black transition shadow-xs ${
                  activeTab === 'register'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {isSubmitting
                  ? activeTab === 'register'
                    ? '送出註冊中...'
                    : '登入中...'
                  : activeTab === 'register'
                  ? '送出註冊並登入'
                  : '登入夥伴帳號'}
              </button>
              {!onContinueAsGuest && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="min-h-[40px] px-4 rounded-xl border border-slate-200 font-bold text-slate-600"
                >
                  取消
                </button>
              )}
            </div>

            {onContinueAsGuest && (
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="w-full min-h-[38px] px-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>訪客瀏覽（無須登入・部分功能受限）</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {showLineGuide && (
        <LineGuideModal
          isContainedInFrame={isContainedInFrame}
          onClose={() => setShowLineGuide(false)}
        />
      )}
    </>
  );
}
