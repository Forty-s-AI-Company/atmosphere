import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { AuthModal, type AuthTab } from './components/AuthModal';
import { CaseCard } from './components/CaseCard';
import { CaseNoteModal } from './components/CaseNoteModal';
import { ComparisonLightbox } from './components/ComparisonLightbox';
import { FilterPopover } from './components/FilterPopover';
import { FilterSidebar } from './components/FilterSidebar';
import { HeaderMenuPopover } from './components/HeaderMenuPopover';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { ModuleSwitcherButton } from './components/ModuleSwitcherButton';
import { ModuleSwitcherModal } from './components/ModuleSwitcherModal';
import { MyReportsModal } from './components/MyReportsModal';
import { PortalHomePage } from './components/PortalHomePage';
import { SettingsModal } from './components/SettingsModal';
import { SharePosterModal } from './components/SharePosterModal';

const HealthModuleWorkspace = lazy(() =>
  import('./components/HealthModuleWorkspace').then((m) => ({
    default: m.HealthModuleWorkspace
  }))
);

const ReportModal = lazy(() =>
  import('./components/ReportModal').then((m) => ({
    default: m.ReportModal
  }))
);
import {
  DATABASE_MODULES,
  type DatabaseModuleId
} from './constants/modules';
import { useAirCases } from './hooks/useAirCases';
import { usePartnerAuth } from './hooks/usePartnerAuth';
import { useToast } from './hooks/useToast';
import { useViewportSimulation } from './hooks/useViewportSimulation';
import { fetchPartnerContact } from './services/authService';
import type { CaseReporter } from './types/auth';
import type {
  AirPurifierCase,
  EvidenceTab,
  ImageGalleryTarget
} from './types/case';
import { getFirstAvailableTab } from './utils/caseHelpers';
import { blurActiveElement } from './utils/domHelpers';
import {
  buildPortalPath,
  parsePortalLocation,
  syncBrowserPortalLocation
} from './utils/portalRoute';

const GUEST_SESSION_KEY = 'air_purifier_guest_acknowledged_v1';

const isAdminOnlyModule = (moduleId: DatabaseModuleId | null): boolean =>
  moduleId === 'bp' || moduleId === 'weight';

function ModuleLoadingScreen({ label }: { label?: string }) {
  return (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center bg-slate-100/95 p-6 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center shadow-md">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
      <p className="mt-3 text-sm font-black text-slate-900">
        {label ? `正在載入「${label}」...` : '資料庫模組載入中...'}
      </p>
      <p className="mt-1 text-xs font-bold text-slate-500">
        正在準備畫面與資料連線，請稍候
      </p>
    </div>
  );
}

export default function App() {
  const { toastMessage, showToast } = useToast();
  const viewport = useViewportSimulation(showToast);
  const airCases = useAirCases();
  const partnerAuth = usePartnerAuth();

  const [activeModule, setActiveModule] = useState<DatabaseModuleId | null>(
    () => {
      const initialLoc = parsePortalLocation();
      if (isAdminOnlyModule(initialLoc.moduleId) && !partnerAuth.isAdmin) {
        return null;
      }
      return initialLoc.moduleId;
    }
  );
  const [urlPartnerId, setUrlPartnerId] = useState<string | null>(
    () => parsePortalLocation().partnerId
  );
  const [isGuestAcknowledged, setIsGuestAcknowledged] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.sessionStorage.getItem(GUEST_SESSION_KEY));
  });
  const [sharedPartnerContact, setSharedPartnerContact] =
    useState<CaseReporter | null>(null);

  const [swappedCards, setSwappedCards] = useState<Record<string, boolean>>({});
  const [lightboxCase, setLightboxCase] = useState<AirPurifierCase | null>(null);
  const [lightboxTab, setLightboxTab] = useState<EvidenceTab>('pm25_hcho');
  const [noteCase, setNoteCase] = useState<AirPurifierCase | null>(null);
  const [sharePosterCase, setSharePosterCase] = useState<AirPurifierCase | null>(
    null
  );
  const [zoomedImage, setZoomedImage] = useState<ImageGalleryTarget | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCase, setEditingCase] = useState<AirPurifierCase | null>(null);
  const [showMyReportsModal, setShowMyReportsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(() => {
    if (typeof window === 'undefined') return false;
    const initialLoc = parsePortalLocation();
    return (
      initialLoc.moduleId !== null &&
      !isAdminOnlyModule(initialLoc.moduleId) &&
      !partnerAuth.currentPartner &&
      !window.sessionStorage.getItem(GUEST_SESSION_KEY)
    );
  });
  const [authInitialTab, setAuthInitialTab] = useState<AuthTab>('login');
  const [authPromptNotice, setAuthPromptNotice] = useState(() => {
    if (typeof window === 'undefined') return '';
    const initialLoc = parsePortalLocation();
    if (
      initialLoc.moduleId &&
      !isAdminOnlyModule(initialLoc.moduleId) &&
      !partnerAuth.currentPartner &&
      !window.sessionStorage.getItem(GUEST_SESSION_KEY)
    ) {
      return DATABASE_MODULES[initialLoc.moduleId].authNotice;
    }
    return '';
  });
  const [pendingModuleAfterAuth, setPendingModuleAfterAuth] =
    useState<DatabaseModuleId | null>(null);
  const [pendingAddAfterAuth, setPendingAddAfterAuth] = useState(false);
  const [pendingNoteCaseAfterAuth, setPendingNoteCaseAfterAuth] =
    useState<AirPurifierCase | null>(null);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showModuleSwitcher, setShowModuleSwitcher] = useState(false);
  const [switchingLabel, setSwitchingLabel] = useState<string | null>(null);
  const switchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  // 支援瀏覽器上一頁 / 下一頁切換首頁入口與子模組
  useEffect(() => {
    const handlePopState = () => {
      const next = parsePortalLocation();
      const guardedModule =
        isAdminOnlyModule(next.moduleId) && !partnerAuth.isAdmin
          ? null
          : next.moduleId;
      setActiveModule(guardedModule);
      setUrlPartnerId(next.partnerId);
      setMenuOpen(false);
      setFilterPopoverOpen(false);
      setShowModuleSwitcher(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [partnerAuth.isAdmin]);

  // 非系統管理員禁止存取尚未開放的高血壓／體重管理模組
  useEffect(() => {
    if (!partnerAuth.isAdmin && isAdminOnlyModule(activeModule)) {
      setActiveModule(null);
      syncBrowserPortalLocation(null, urlPartnerId, 'replace');
    }
  }, [activeModule, partnerAuth.isAdmin, urlPartnerId]);

  // 若直接透過模組網址進入、且尚未登入或確認訪客身分，開啟該模組登入／訪客閘門
  useEffect(() => {
    if (
      !activeModule ||
      (isAdminOnlyModule(activeModule) && !partnerAuth.isAdmin) ||
      partnerAuth.currentPartner ||
      isGuestAcknowledged
    ) {
      return;
    }
    setAuthInitialTab('login');
    setAuthPromptNotice(DATABASE_MODULES[activeModule].authNotice);
    setShowAuthModal(true);
  }, [
    activeModule,
    partnerAuth.currentPartner,
    partnerAuth.isAdmin,
    isGuestAcknowledged
  ]);

  // 裝置預覽模式僅限系統管理員；一般帳號與訪客自動維持原生自適應排版
  useEffect(() => {
    if (!partnerAuth.isAdmin && viewport.viewportMode !== 'auto') {
      viewport.selectViewport('auto');
    }
  }, [partnerAuth.isAdmin, viewport]);

  // 若已登入且目前網址尚未帶 ID，自動將網址補上 /{partnerId}（保留目前所在模組）
  useEffect(() => {
    if (partnerAuth.currentPartner && !urlPartnerId) {
      const id = partnerAuth.currentPartner.partnerId;
      syncBrowserPortalLocation(activeModule, id, 'replace');
      setUrlPartnerId(id);
    }
  }, [partnerAuth.currentPartner, urlPartnerId, activeModule]);

  // 依據網址結尾的夥伴 ID 查詢公開 LINE 聯絡資訊
  useEffect(() => {
    let active = true;
    if (!urlPartnerId) {
      setSharedPartnerContact(null);
      return;
    }

    if (partnerAuth.currentPartner?.partnerId === urlPartnerId) {
      setSharedPartnerContact({
        partnerId: partnerAuth.currentPartner.partnerId,
        name: partnerAuth.currentPartner.name,
        lineUrl: partnerAuth.currentPartner.lineUrl
      });
      return;
    }

    fetchPartnerContact(urlPartnerId)
      .then((contact) => {
        if (active) {
          setSharedPartnerContact(contact);
        }
      })
      .catch(() => {
        if (active) setSharedPartnerContact(null);
      });

    return () => {
      active = false;
    };
  }, [urlPartnerId, partnerAuth.currentPartner]);

  const activeLineContact = useMemo(() => {
    if (urlPartnerId) {
      return sharedPartnerContact;
    }
    return partnerAuth.currentPartner
      ? {
          partnerId: partnerAuth.currentPartner.partnerId,
          name: partnerAuth.currentPartner.name,
          lineUrl: partnerAuth.currentPartner.lineUrl
        }
      : null;
  }, [urlPartnerId, sharedPartnerContact, partnerAuth.currentPartner]);

  const myUploadedCases = useMemo(() => {
    const partnerId = partnerAuth.currentPartner?.partnerId;
    if (!partnerId) return [];
    return airCases.cases
      .filter((item) => {
        if (item.isDefaultSample) return false;
        if (partnerAuth.isAdmin) return true;
        return item.reporter?.partnerId === partnerId;
      })
      .sort(
        (a, b) =>
          new Date(b.testDate).getTime() - new Date(a.testDate).getTime()
      );
  }, [airCases.cases, partnerAuth.currentPartner, partnerAuth.isAdmin]);

  const handleToggleSwap = (id: string) => {
    setSwappedCards((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleOpenLightbox = (item: AirPurifierCase) => {
    setLightboxTab(getFirstAvailableTab(item));
    setLightboxCase(item);
  };

  const handleZoomImage = (target: ImageGalleryTarget) => {
    setZoomedImage(target);
  };

  const handleEditCase = (item: AirPurifierCase) => {
    setShowMyReportsModal(false);
    setEditingCase(item);
    setShowAddModal(true);
  };

  const handleDeleteCase = async (id: string) => {
    try {
      await airCases.deleteCase(id);
      if (lightboxCase?.id === id) {
        setLightboxCase(null);
      }
      if (noteCase?.id === id) {
        setNoteCase(null);
      }
      showToast('🗑️ 已移除該筆實測案例');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : '刪除失敗，請確認權限'
      );
    }
  };

  const handleOpenNote = (item: AirPurifierCase) => {
    if (partnerAuth.isAuthenticated) {
      setNoteCase(item);
      return;
    }
    setPendingAddAfterAuth(false);
    setPendingNoteCaseAfterAuth(item);
    setAuthInitialTab('login');
    setAuthPromptNotice('請先登入帳號，即可查看現場筆記與詳細時間紀錄');
    setShowAuthModal(true);
  };

  const startSwitchLoading = (label: string) => {
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
    }
    setSwitchingLabel(label);
    switchTimerRef.current = window.setTimeout(() => {
      setSwitchingLabel(null);
      switchTimerRef.current = null;
    }, 220);
  };

  const enterModule = (
    moduleId: DatabaseModuleId,
    historyMode: 'push' | 'replace' = 'push',
    partnerOverride?: string | null
  ) => {
    if (isAdminOnlyModule(moduleId) && !partnerAuth.isAdmin) {
      return;
    }
    const targetPartner =
      partnerOverride !== undefined
        ? partnerOverride
        : partnerAuth.currentPartner?.partnerId ?? urlPartnerId;
    if (activeModule !== moduleId) {
      startSwitchLoading(DATABASE_MODULES[moduleId].shortTitle);
    }
    setActiveModule(moduleId);
    setMenuOpen(false);
    setFilterPopoverOpen(false);
    setShowModuleSwitcher(false);
    syncBrowserPortalLocation(moduleId, targetPartner, historyMode);
  };

  const handleBackToPortal = () => {
    const targetPartner = partnerAuth.currentPartner?.partnerId ?? urlPartnerId;
    if (activeModule !== null) {
      startSwitchLoading('資料庫入口首頁');
    }
    setActiveModule(null);
    setMenuOpen(false);
    setFilterPopoverOpen(false);
    setShowModuleSwitcher(false);
    syncBrowserPortalLocation(null, targetPartner, 'push');
  };

  const handleSelectModuleFromPortal = (moduleId: DatabaseModuleId) => {
    if (isAdminOnlyModule(moduleId) && !partnerAuth.isAdmin) {
      return;
    }
    if (partnerAuth.isAuthenticated || isGuestAcknowledged) {
      enterModule(moduleId, 'push');
      return;
    }
    setPendingAddAfterAuth(false);
    setPendingNoteCaseAfterAuth(null);
    setPendingModuleAfterAuth(moduleId);
    setAuthInitialTab('login');
    setAuthPromptNotice(DATABASE_MODULES[moduleId].authNotice);
    setShowAuthModal(true);
  };

  const handleContinueAsGuest = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(GUEST_SESSION_KEY, '1');
    }
    setIsGuestAcknowledged(true);
    setShowAuthModal(false);
    setPendingAddAfterAuth(false);
    setPendingNoteCaseAfterAuth(null);
    setAuthPromptNotice('');

    if (pendingModuleAfterAuth) {
      const targetModule = pendingModuleAfterAuth;
      setPendingModuleAfterAuth(null);
      enterModule(targetModule, 'push');
    }
    showToast('👀 目前為訪客瀏覽模式（部分功能需登入帳號）');
  };

  const handleClickAdd = () => {
    setEditingCase(null);
    if (partnerAuth.isAuthenticated) {
      setShowAddModal(true);
      return;
    }
    setPendingModuleAfterAuth(null);
    setPendingNoteCaseAfterAuth(null);
    setPendingAddAfterAuth(true);
    setAuthPromptNotice('請先登入或註冊帳號，即可發布實測紀錄');
    setAuthInitialTab(
      partnerAuth.hasRegisteredAccounts() ? 'login' : 'register'
    );
    setShowAuthModal(true);
  };

  const handleOpenAuthFromSettings = (tab: AuthTab) => {
    setPendingModuleAfterAuth(null);
    setPendingAddAfterAuth(false);
    setPendingNoteCaseAfterAuth(null);
    setAuthPromptNotice('');
    setAuthInitialTab(tab);
    setShowAuthModal(true);
  };

  const handleCopyShareLink = async (partnerId: string) => {
    const shareUrl = `${window.location.origin}${buildPortalPath(
      activeModule,
      partnerId
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(`🔗 已複製您的專屬分享連結：${shareUrl}`);
    } catch {
      showToast(`🔗 您的專屬連結：${shareUrl}`);
    }
  };

  const isFrameVisible =
    viewport.viewportMode !== 'auto' && viewport.viewportMode !== 'desktop';

  const lightboxNode = lightboxCase && (
    <ComparisonLightbox
      lightboxCase={lightboxCase}
      activeTab={lightboxTab}
      isCompactDevice={viewport.isCompactDevice}
      isPortraitView={viewport.isPortraitView}
      isContainedInFrame={isFrameVisible}
      onChangeTab={setLightboxTab}
      onZoomImage={handleZoomImage}
      onClose={() => setLightboxCase(null)}
    />
  );

  const noteNode = noteCase && (
    <CaseNoteModal
      item={noteCase}
      isContainedInFrame={isFrameVisible}
      onClose={() => setNoteCase(null)}
    />
  );

  const sharePosterContact: CaseReporter | null = sharePosterCase
    ? partnerAuth.currentPartner
      ? {
          partnerId: partnerAuth.currentPartner.partnerId,
          name: partnerAuth.currentPartner.name,
          lineUrl: partnerAuth.currentPartner.lineUrl
        }
      : activeLineContact ?? sharePosterCase.reporter ?? null
    : null;

  const sharePosterNode = sharePosterCase && (
    <SharePosterModal
      item={sharePosterCase}
      contact={sharePosterContact}
      isContainedInFrame={isFrameVisible}
      onNotify={showToast}
      onClose={() => setSharePosterCase(null)}
    />
  );

  const settingsNode = showSettingsModal && (
    <SettingsModal
      viewportMode={viewport.viewportMode}
      mobileOrientation={viewport.mobileOrientation}
      tabletOrientation={viewport.tabletOrientation}
      isContainedInFrame={isFrameVisible}
      cloudReady={airCases.cloudReady}
      currentPartner={partnerAuth.currentPartner}
      isAdmin={partnerAuth.isAdmin}
      myReportCount={myUploadedCases.length}
      onOpenMyReports={() => setShowMyReportsModal(true)}
      onOpenAuth={handleOpenAuthFromSettings}
      onUpdateLineUrl={async (rawLineUrl) => {
        const updated = await partnerAuth.updateLineUrl(rawLineUrl);
        if (urlPartnerId === updated.partnerId) {
          setSharedPartnerContact({
            partnerId: updated.partnerId,
            name: updated.name,
            lineUrl: updated.lineUrl
          });
        }
        showToast(
          updated.lineUrl
            ? '✅ 已更新您的 LINE 加好友連結'
            : 'ℹ️ 已清除 LINE 加好友連結'
        );
      }}
      onCopyShareLink={handleCopyShareLink}
      onLogout={async () => {
        const prevId = partnerAuth.currentPartner?.partnerId;
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(GUEST_SESSION_KEY, '1');
        }
        setIsGuestAcknowledged(true);
        await partnerAuth.logout();
        setShowMyReportsModal(false);
        const nextModule = isAdminOnlyModule(activeModule) ? null : activeModule;
        if (nextModule !== activeModule) {
          setActiveModule(null);
        }
        const nextPartnerId =
          prevId && urlPartnerId === prevId ? null : urlPartnerId;
        if (nextPartnerId !== urlPartnerId) {
          setUrlPartnerId(null);
          setSharedPartnerContact(null);
        }
        syncBrowserPortalLocation(nextModule, nextPartnerId, 'replace');
        showToast('👋 已登出帳號，目前切換為訪客瀏覽模式');
      }}
      onSelectViewport={(mode) => {
        viewport.selectViewport(mode);
        setFilterPopoverOpen(false);
        setMenuOpen(false);
      }}
      onToggleMobileOrientation={viewport.toggleMobileOrientation}
      onToggleTabletOrientation={viewport.toggleTabletOrientation}
      showResetSampleButton={airCases.showSampleCases}
      onResetDefaultCases={() => {
        airCases.resetToDefaultCases();
        showToast('🔄 已還原預設示範資料庫');
      }}
      onClose={() => setShowSettingsModal(false)}
    />
  );

  const myReportsNode =
    showMyReportsModal && partnerAuth.currentPartner && (
      <MyReportsModal
        currentPartner={partnerAuth.currentPartner}
        isAdmin={partnerAuth.isAdmin}
        myCases={myUploadedCases}
        isContainedInFrame={isFrameVisible}
        onViewCase={(item) => handleOpenLightbox(item)}
        onEditCase={handleEditCase}
        onDeleteCase={handleDeleteCase}
        onCreateNew={handleClickAdd}
        onClose={() => setShowMyReportsModal(false)}
      />
    );

  const authNode = showAuthModal && (
    <AuthModal
      initialTab={authInitialTab}
      promptNotice={authPromptNotice || undefined}
      isContainedInFrame={isFrameVisible}
      onRegister={partnerAuth.register}
      onLogin={partnerAuth.login}
      onSuccess={(profile, mode) => {
        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(GUEST_SESSION_KEY);
        }
        setIsGuestAcknowledged(false);
        setShowAuthModal(false);
        setAuthPromptNotice('');
        const targetModule = pendingModuleAfterAuth ?? activeModule;
        setPendingModuleAfterAuth(null);

        if (targetModule && targetModule !== activeModule) {
          enterModule(targetModule, 'push', profile.partnerId);
        } else {
          syncBrowserPortalLocation(targetModule, profile.partnerId, 'replace');
        }
        setUrlPartnerId(profile.partnerId);
        setSharedPartnerContact({
          partnerId: profile.partnerId,
          name: profile.name,
          lineUrl: profile.lineUrl
        });
        showToast(
          mode === 'register'
            ? `🎉 歡迎加入，${profile.name}（${profile.partnerId}）！`
            : `👋 歡迎回來，${profile.name}（${profile.partnerId}）`
        );
        if (pendingAddAfterAuth) {
          setPendingAddAfterAuth(false);
          setEditingCase(null);
          setShowAddModal(true);
        } else if (pendingNoteCaseAfterAuth) {
          const targetCase = pendingNoteCaseAfterAuth;
          setPendingNoteCaseAfterAuth(null);
          setNoteCase(targetCase);
        }
      }}
      onContinueAsGuest={
        !partnerAuth.isAuthenticated ? handleContinueAsGuest : undefined
      }
      onClose={() => {
        setShowAuthModal(false);
        setPendingModuleAfterAuth(null);
        setPendingAddAfterAuth(false);
        setPendingNoteCaseAfterAuth(null);
        setAuthPromptNotice('');
      }}
    />
  );

  const moduleSwitcherNode = showModuleSwitcher &&
    partnerAuth.isAdmin &&
    activeModule !== null && (
      <ModuleSwitcherModal
        currentModuleId={activeModule}
        isAdmin={partnerAuth.isAdmin}
        isContainedInFrame={isFrameVisible}
        onSelectModule={(modId) => enterModule(modId, 'push')}
        onBackToPortal={handleBackToPortal}
        onClose={() => setShowModuleSwitcher(false)}
      />
    );

  return (
    <div
      className={`w-full h-dvh flex flex-col overflow-hidden font-sans select-none sm:select-auto ${
        isFrameVisible
          ? 'bg-slate-950'
          : 'bg-slate-100 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]'
      }`}
    >
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] bg-slate-900/95 text-white px-4 py-2.5 rounded-full shadow-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {toastMessage}
        </div>
      )}

      {/* 裝置外框舞台 */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center overflow-hidden ${
          isFrameVisible
            ? 'p-2 sm:p-4 bg-slate-950 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]'
            : 'bg-slate-100'
        }`}
      >
        <div
          style={viewport.getDeviceFrameStyle()}
          className={`relative bg-slate-100 text-slate-800 flex flex-col overflow-hidden transition-all duration-300 ${
            isFrameVisible
              ? 'rounded-[28px] border-[6px] border-slate-800 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)]'
              : 'w-full h-full'
          }`}
        >
          {/* 應用程式內部旋轉容器 */}
          <div
            style={
              viewport.forceLandscape && viewport.viewportMode === 'mobile'
                ? {
                    position: 'absolute',
                    top: 0,
                    left: '100%',
                    width: '768px',
                    height: '378px',
                    transformOrigin: 'top left',
                    transform: 'rotate(90deg)',
                    zIndex: 45
                  }
                : undefined
            }
            className={
              viewport.forceLandscape && viewport.viewportMode !== 'mobile'
                ? 'fixed top-0 left-full w-[100vh] h-[100vw] origin-top-left rotate-90 z-40 bg-slate-100 text-slate-800 flex flex-col overflow-hidden'
                : 'relative w-full h-full bg-slate-100 text-slate-800 flex flex-col overflow-hidden'
            }
          >
            {switchingLabel ? (
              <ModuleLoadingScreen label={switchingLabel} />
            ) : activeModule === null ||
            (isAdminOnlyModule(activeModule) && !partnerAuth.isAdmin) ? (
              <PortalHomePage
                currentPartner={partnerAuth.currentPartner}
                isAdmin={partnerAuth.isAdmin}
                activeLineContact={activeLineContact}
                airCaseCount={airCases.cases.length}
                isSyncingAirCases={airCases.isSyncingCloud}
                onSelectModule={handleSelectModuleFromPortal}
                onOpenAuth={() => handleOpenAuthFromSettings('login')}
                onOpenSettings={() => setShowSettingsModal(true)}
              />
            ) : partnerAuth.isAdmin &&
              (activeModule === 'bp' || activeModule === 'weight') ? (
              <Suspense
                fallback={
                  <ModuleLoadingScreen
                    label={DATABASE_MODULES[activeModule].shortTitle}
                  />
                }
              >
                <HealthModuleWorkspace
                  moduleId={activeModule}
                  currentPartner={partnerAuth.currentPartner}
                  isAdmin={partnerAuth.isAdmin}
                  activeLineContact={activeLineContact}
                  onOpenModuleSwitcher={() => setShowModuleSwitcher(true)}
                  onBackToPortal={handleBackToPortal}
                  onOpenAuth={() => handleOpenAuthFromSettings('login')}
                  onOpenSettings={() => setShowSettingsModal(true)}
                  onNotify={showToast}
                />
              </Suspense>
            ) : (
              <>
                <AppHeader
                  menuOpen={menuOpen}
                  hasLineContact={Boolean(activeLineContact?.lineUrl)}
                  activeFilterCount={airCases.activeFilterCount}
                  forceLandscape={viewport.forceLandscape}
                  currentPartner={partnerAuth.currentPartner}
                  isAdmin={partnerAuth.isAdmin}
                  titleSlot={
                    <ModuleSwitcherButton
                      currentModuleId="air"
                      canSwitchModules={partnerAuth.isAdmin}
                      onOpenSwitcher={() => {
                        setMenuOpen(false);
                        setFilterPopoverOpen(false);
                        setShowModuleSwitcher(true);
                      }}
                    />
                  }
                  onBackToPortal={
                    partnerAuth.isAdmin ? handleBackToPortal : undefined
                  }
                  onAccountClick={() => {
                    setShowModuleSwitcher(false);
                    setFilterPopoverOpen(false);
                    setMenuOpen(false);
                    if (partnerAuth.currentPartner) {
                      setShowSettingsModal(true);
                    } else {
                      handleOpenAuthFromSettings('login');
                    }
                  }}
                  onToggleMenu={() => {
                    setShowModuleSwitcher(false);
                    setFilterPopoverOpen(false);
                    setMenuOpen((prev) => !prev);
                  }}
                  onExitLandscape={viewport.exitLandscape}
                  filterPopoverSlot={
                    viewport.isCompactDevice &&
                    filterPopoverOpen && (
                      <FilterPopover
                        selectedLocation={airCases.selectedLocation}
                        locationOptions={airCases.dynamicLocationOptions}
                        selectedScenario={airCases.selectedScenario}
                        sortBy={airCases.sortBy}
                        activePill={airCases.activePill}
                        activeFilterCount={airCases.activeFilterCount}
                        filterPills={airCases.filterPills}
                        onSelectLocation={airCases.setSelectedLocation}
                        onSelectScenario={airCases.setSelectedScenario}
                        onChangeSortBy={airCases.setSortBy}
                        onSelectPill={airCases.setActivePill}
                        onResetFilters={airCases.resetFilters}
                        onClose={() => setFilterPopoverOpen(false)}
                      />
                    )
                  }
                  menuPopoverSlot={
                    menuOpen && (
                      <HeaderMenuPopover
                        activeLineContact={activeLineContact}
                        currentPartner={partnerAuth.currentPartner}
                        isAdmin={partnerAuth.isAdmin}
                        isCompactDevice={viewport.isCompactDevice}
                        activeFilterCount={airCases.activeFilterCount}
                        myReportCount={myUploadedCases.length}
                        onOpenFilter={() => {
                          setMenuOpen(false);
                          setFilterPopoverOpen(true);
                        }}
                        onOpenMyReports={() => setShowMyReportsModal(true)}
                        onAddReport={handleClickAdd}
                        onOpenAuth={() => handleOpenAuthFromSettings('login')}
                        onOpenSettings={() => setShowSettingsModal(true)}
                        onBackToPortal={
                          partnerAuth.isAdmin ? handleBackToPortal : undefined
                        }
                        onClose={() => setMenuOpen(false)}
                      />
                    )
                  }
                />

                <div className="flex-1 flex flex-row min-h-0 overflow-hidden">
                  {!viewport.isCompactDevice && (
                    <FilterSidebar
                      databaseStats={airCases.databaseStats}
                      selectedLocation={airCases.selectedLocation}
                      locationOptions={airCases.dynamicLocationOptions}
                      selectedScenario={airCases.selectedScenario}
                      sortBy={airCases.sortBy}
                      activePill={airCases.activePill}
                      activeFilterCount={airCases.activeFilterCount}
                      filterPills={airCases.filterPills}
                      onSelectLocation={airCases.setSelectedLocation}
                      onSelectScenario={airCases.setSelectedScenario}
                      onChangeSortBy={airCases.setSortBy}
                      onSelectPill={airCases.setActivePill}
                      onResetFilters={airCases.resetFilters}
                    />
                  )}

                  <main
                    onPointerDown={(e) => {
                      const target = e.target;
                      if (
                        !(
                          target instanceof HTMLInputElement ||
                          target instanceof HTMLTextAreaElement ||
                          target instanceof HTMLSelectElement
                        )
                      ) {
                        blurActiveElement();
                      }
                    }}
                    className="flex-1 h-full overflow-y-auto snap-y snap-mandatory p-3 sm:p-4 bg-slate-100"
                  >
                    {airCases.filteredAndSortedCases.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 p-8 text-center">
                        {airCases.cases.length === 0 ? (
                          <>
                            <p className="text-slate-800 font-black text-sm sm:text-base">
                              目前尚無實測見證紀錄
                            </p>
                            <p className="mt-1.5 text-xs text-slate-500 max-w-xs">
                              點擊右上角功能選單或下方按鈕，即可新增第一筆現場實測數據。
                            </p>
                            <button
                              type="button"
                              onClick={handleClickAdd}
                              className="mt-4 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition"
                            >
                              ＋ 新增實測回報
                            </button>
                          </>
                        ) : (
                          <>
                            <p className="text-slate-700 font-bold text-sm sm:text-base">
                              此篩選條件下尚無對應實測紀錄
                            </p>
                            <button
                              type="button"
                              onClick={airCases.resetFilters}
                              className="mt-3 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
                            >
                              顯示全部實測案例
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="h-full flex flex-col gap-4 max-w-6xl mx-auto">
                        {airCases.filteredAndSortedCases.map((item) => {
                          const isOwner = Boolean(
                            partnerAuth.currentPartner &&
                              item.reporter?.partnerId ===
                                partnerAuth.currentPartner.partnerId
                          );
                          const canManageCase =
                            !item.isDefaultSample &&
                            (partnerAuth.isAdmin || isOwner);
                          return (
                            <CaseCard
                              key={item.id}
                              item={item}
                              isSwapped={Boolean(swappedCards[item.id])}
                              isPortraitView={viewport.isPortraitView}
                              canManage={canManageCase}
                              canViewNotes={partnerAuth.isAuthenticated}
                              onToggleSwap={handleToggleSwap}
                              onOpenLightbox={handleOpenLightbox}
                              onOpenNote={handleOpenNote}
                              onShareCase={(target) => setSharePosterCase(target)}
                              onZoomImage={handleZoomImage}
                              onEdit={handleEditCase}
                              onDelete={handleDeleteCase}
                            />
                          );
                        })}
                      </div>
                    )}
                  </main>
                </div>
              </>
            )}

            {isFrameVisible && myReportsNode}
            {isFrameVisible && lightboxNode}
            {isFrameVisible && noteNode}
            {isFrameVisible && sharePosterNode}
            {isFrameVisible && settingsNode}
            {isFrameVisible && authNode}
            {isFrameVisible && moduleSwitcherNode}
          </div>
        </div>
      </div>

      {!isFrameVisible && myReportsNode}
      {!isFrameVisible && lightboxNode}
      {!isFrameVisible && noteNode}
      {!isFrameVisible && sharePosterNode}
      {!isFrameVisible && settingsNode}
      {!isFrameVisible && authNode}
      {!isFrameVisible && moduleSwitcherNode}

      {showAddModal && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center">
              <div className="rounded-2xl bg-white px-5 py-4 shadow-2xl flex items-center gap-2.5 text-xs font-black text-slate-800">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>載入實測編輯器與隱私模糊模組中...</span>
              </div>
            </div>
          }
        >
          <ReportModal
            currentPartner={partnerAuth.currentPartner}
            editingCase={editingCase}
            onSubmitCase={async (saved) => {
              if (editingCase) {
                const updated = await airCases.updateCase(saved);
                if (lightboxCase?.id === updated.id) {
                  setLightboxCase(updated);
                }
                if (noteCase?.id === updated.id) {
                  setNoteCase(updated);
                }
                setShowAddModal(false);
                setEditingCase(null);
                showToast('✅ 已更新實測案例內容');
              } else {
                await airCases.addCase(saved);
                setShowAddModal(false);
                showToast('✅ 已發布多階段實測案例！可點擊「🔍 放大對比」檢視分頁');
              }
            }}
            onZoomImage={handleZoomImage}
            onNotify={showToast}
            onClose={() => {
              setShowAddModal(false);
              setEditingCase(null);
            }}
          />
        </Suspense>
      )}

      {zoomedImage && (
        <ImagePreviewModal
          slides={zoomedImage.slides}
          initialUrl={zoomedImage.initialUrl}
          initialCategory={zoomedImage.initialCategory}
          title={zoomedImage.title}
          onClose={() => setZoomedImage(null)}
        />
      )}
    </div>
  );
}
