import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, HelpCircle, User, X } from 'lucide-react';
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
  const [recoveryHint, setRecoveryHint] = useState<'id' | 'password' | null>(
    null
  );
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
    setRecoveryHint(null);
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

  const isLoginReady =
    loginForm.partnerId.trim().length > 0 && loginForm.password.length > 0;
  const isRegisterReady =
    registerForm.inviteCode.trim().length > 0 &&
    registerForm.name.trim().length > 0 &&
    registerForm.partnerId.trim().length > 0 &&
    registerForm.password.length >= 6 &&
    registerForm.confirmPassword.length >= 6;

  return (
    <>
      <div
        className={`${
          isContainedInFrame ? 'absolute inset-0' : 'fixed inset-0'
        } z-[88] bg-white flex flex-col overflow-hidden`}
      >
        {/* 頂部右上角極簡關閉鈕 */}
        <div className="shrink-0 px-4 pt-[calc(0.625rem+env(safe-area-inset-top))] pb-1 flex items-center justify-end">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="關閉帳號視窗"
            className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 主體置中捲動區 */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col">
          <div
            className={`w-full max-w-sm mx-auto flex-1 flex flex-col ${
              activeTab === 'login' ? 'justify-center py-4' : 'py-2'
            }`}
          >
            {/* 品牌 Logo 與副標題（無背景透明去背圖） */}
            <div className="text-center mb-5 sm:mb-6">
              <img
                src="/lohas-logo.png"
                alt="Life Hope 樂活團隊檢測+"
                className="h-20 sm:h-24 w-auto object-contain mx-auto select-none"
              />
              <div className="mt-2 text-sm sm:text-base font-extrabold tracking-wide text-[#0f3563]">
                樂活團隊檢測+
              </div>
            </div>

            {promptNotice && (
              <div className="mb-4 rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs text-sky-900 font-bold text-center">
                {promptNotice}
              </div>
            )}

            {errorMessage && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700 font-bold">
                {errorMessage}
              </div>
            )}

            {activeTab === 'login' ? (
              <div className="space-y-4">
                <form
                  id="auth-login-form"
                  onSubmit={handleLoginSubmit}
                  className="space-y-3.5"
                >
                  <div>
                    <input
                      type="text"
                      name="username"
                      autoComplete="username"
                      required
                      aria-label="會員編號"
                      value={loginForm.partnerId}
                      onChange={(e) =>
                        setLoginForm({
                          ...loginForm,
                          partnerId: e.target.value
                        })
                      }
                      placeholder="請輸入會員編號"
                      className="w-full h-12 rounded-xl border border-slate-400/90 focus:border-slate-900 px-4 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white uppercase outline-none transition"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      autoComplete="current-password"
                      required
                      aria-label="密碼"
                      value={loginForm.password}
                      onChange={(e) =>
                        setLoginForm({
                          ...loginForm,
                          password: e.target.value
                        })
                      }
                      placeholder="請輸入密碼"
                      className="w-full h-12 rounded-xl border border-slate-400/90 focus:border-slate-900 pl-4 pr-11 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1 pt-0.5 text-[13px] font-medium text-slate-700">
                    <button
                      type="button"
                      onClick={() =>
                        setRecoveryHint((prev) => (prev === 'id' ? null : 'id'))
                      }
                      className="hover:text-slate-950 transition"
                    >
                      忘記編號
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRecoveryHint((prev) =>
                          prev === 'password' ? null : 'password'
                        )
                      }
                      className="hover:text-slate-950 transition"
                    >
                      忘記密碼
                    </button>
                  </div>

                  {recoveryHint && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 font-medium leading-relaxed">
                      {recoveryHint === 'id'
                        ? '會員編號為您註冊時設定之數字編號（例：102488），若遺忘請聯繫您的推薦人或系統管理員協助查詢。'
                        : '目前採離線雜湊驗證無法直接寄發重設信，若忘記密碼請聯繫系統管理員為您重設帳號密碼。'}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full h-12 rounded-full text-[15px] font-bold text-white transition disabled:opacity-60 ${
                      isLoginReady
                        ? 'bg-slate-900 hover:bg-slate-800 shadow-sm'
                        : 'bg-[#787c82] hover:bg-[#64686e]'
                    }`}
                  >
                    {isSubmitting ? '登入中...' : '登入'}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => handleSwitchTab('register')}
                  className="w-full h-11 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[15px] font-bold transition"
                >
                  註冊
                </button>

                {onContinueAsGuest && (
                  <button
                    type="button"
                    onClick={onContinueAsGuest}
                    className="w-full h-10 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100/70 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>訪客瀏覽（無須登入・部分功能受限）</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5 pb-4">
                <form
                  id="auth-register-form"
                  onSubmit={handleRegisterSubmit}
                  className="space-y-3"
                >
                  <div>
                    <input
                      type="text"
                      name="inviteCode"
                      autoComplete="off"
                      required
                      aria-label="團隊邀請碼"
                      value={registerForm.inviteCode}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          inviteCode: e.target.value
                        })
                      }
                      placeholder="請輸入團隊邀請碼 *"
                      className="w-full h-11 rounded-xl border border-slate-400/90 focus:border-slate-900 px-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white uppercase tracking-wider outline-none transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      name="partnerName"
                      autoComplete="name"
                      required
                      aria-label="姓名"
                      value={registerForm.name}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          name: e.target.value
                        })
                      }
                      placeholder="姓名 *"
                      className="w-full h-11 rounded-xl border border-slate-400/90 focus:border-slate-900 px-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white outline-none transition"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      name="registerPartnerId"
                      autoComplete="off"
                      required
                      aria-label="會員編號"
                      value={registerForm.partnerId}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          partnerId: e.target.value
                        })
                      }
                      placeholder="會員編號（例：102488）*"
                      className="w-full h-11 rounded-xl border border-slate-400/90 focus:border-slate-900 px-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white outline-none transition [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="newPassword"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      aria-label="密碼"
                      value={registerForm.password}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          password: e.target.value
                        })
                      }
                      placeholder="密碼（至少 6 碼）*"
                      className="w-full h-11 rounded-xl border border-slate-400/90 focus:border-slate-900 pl-3.5 pr-11 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>

                  <div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="confirmNewPassword"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      aria-label="確認密碼"
                      value={registerForm.confirmPassword}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          confirmPassword: e.target.value
                        })
                      }
                      placeholder="確認密碼 *"
                      className="w-full h-11 rounded-xl border border-slate-400/90 focus:border-slate-900 px-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white outline-none transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between px-0.5 text-xs">
                      <span className="font-semibold text-slate-600">
                        LINE 加好友連結（非必填）
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowLineGuide(true)}
                        className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>如何取得連結？</span>
                      </button>
                    </div>
                    <input
                      type="url"
                      name="lineUrl"
                      autoComplete="off"
                      aria-label="LINE 加好友連結"
                      value={registerForm.lineUrl}
                      onChange={(e) =>
                        setRegisterForm({
                          ...registerForm,
                          lineUrl: e.target.value
                        })
                      }
                      placeholder="https://line.me/ti/p/..."
                      className="w-full h-11 rounded-xl border border-slate-400/90 focus:border-slate-900 px-3.5 text-[15px] font-medium text-slate-900 placeholder:text-slate-400 bg-white outline-none transition"
                    />
                  </div>

                  <div className="sticky bottom-0 bg-white/95 backdrop-blur-xs pt-2 pb-1 space-y-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`w-full h-11 sm:h-12 rounded-full text-[15px] font-bold text-white transition disabled:opacity-60 ${
                        isRegisterReady
                          ? 'bg-slate-900 hover:bg-slate-800 shadow-sm'
                          : 'bg-[#787c82] hover:bg-[#64686e]'
                      }`}
                    >
                      {isSubmitting ? '送出中...' : '註冊'}
                    </button>
                  </div>
                </form>

                <button
                  type="button"
                  onClick={() => handleSwitchTab('login')}
                  className="w-full h-11 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[15px] font-bold transition"
                >
                  已有帳號・返回登入
                </button>

                {onContinueAsGuest && (
                  <button
                    type="button"
                    onClick={onContinueAsGuest}
                    className="w-full h-10 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100/70 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>訪客瀏覽（無須登入・部分功能受限）</span>
                  </button>
                )}
              </div>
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
