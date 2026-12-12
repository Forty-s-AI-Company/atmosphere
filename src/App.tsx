import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Settings } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { AuthModal, type AuthTab } from './components/AuthModal';
import { CaseCard } from './components/CaseCard';
import { CaseNoteModal } from './components/CaseNoteModal';
import { ComparisonLightbox } from './components/ComparisonLightbox';
import { FilterPopover } from './components/FilterPopover';
import { FilterSidebar } from './components/FilterSidebar';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { MyReportsModal } from './components/MyReportsModal';
import { PortraitOverlay } from './components/PortraitOverlay';
import { ReportModal } from './components/ReportModal';
import { SettingsModal } from './components/SettingsModal';
import { useAirCases } from './hooks/useAirCases';
import { usePartnerAuth } from './hooks/usePartnerAuth';
import { useToast } from './hooks/useToast';
import { useViewportSimulation } from './hooks/useViewportSimulation';
import {
  fetchPartnerContact,
  normalizePartnerId
} from './services/authService';
import type { CaseReporter } from './types/auth';
import type { AirPurifierCase, EvidenceTab } from './types/case';
import { getFirstAvailableTab } from './utils/caseHelpers';

const extractPartnerIdFromLocation = (): string | null => {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const queryId = params.get('id') ?? params.get('p');
  if (queryId && /^[A-Za-z0-9_-]{2,32}$/.test(queryId.trim())) {
    return normalizePartnerId(queryId);
  }

  const segments = window.location.pathname.split('/').filter(Boolean);
  if (segments.length === 1) {
    const candidate = segments[0];
    if (/^[A-Za-z0-9_-]{2,32}$/.test(candidate)) {
      return normalizePartnerId(candidate);
    }
  }

  return null;
};

const syncBrowserUrlPartnerId = (partnerId: string | null) => {
  if (typeof window === 'undefined') return;
  const targetPath = partnerId ? `/${partnerId}` : '/';
  if (window.location.pathname !== targetPath || window.location.search) {
    window.history.replaceState(null, '', targetPath);
  }
};

function LineBrandIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

export default function App() {
  const { toastMessage, showToast } = useToast();
  const viewport = useViewportSimulation(showToast);
  const airCases = useAirCases();
  const partnerAuth = usePartnerAuth();

  const [urlPartnerId, setUrlPartnerId] = useState<string | null>(
    extractPartnerIdFromLocation
  );
  const [sharedPartnerContact, setSharedPartnerContact] =
    useState<CaseReporter | null>(null);

  const [swappedCards, setSwappedCards] = useState<Record<string, boolean>>({});
  const [lightboxCase, setLightboxCase] = useState<AirPurifierCase | null>(null);
  const [lightboxTab, setLightboxTab] = useState<EvidenceTab>('pm25_hcho');
  const [noteCase, setNoteCase] = useState<AirPurifierCase | null>(null);
  const [zoomedImage, setZoomedImage] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCase, setEditingCase] = useState<AirPurifierCase | null>(null);
  const [showMyReportsModal, setShowMyReportsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<AuthTab>('register');
  const [authPromptNotice, setAuthPromptNotice] = useState('');
  const [pendingAddAfterAuth, setPendingAddAfterAuth] = useState(false);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);

  // 若已登入且目前網址尚未帶 ID，自動將網址補上 /{partnerId}
  useEffect(() => {
    if (partnerAuth.currentPartner && !urlPartnerId) {
      const id = partnerAuth.currentPartner.partnerId;
      syncBrowserUrlPartnerId(id);
      setUrlPartnerId(id);
    }
  }, [partnerAuth.currentPartner, urlPartnerId]);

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
      .filter(
        (item) =>
          !item.isDefaultSample && item.reporter?.partnerId === partnerId
      )
      .sort(
        (a, b) =>
          new Date(b.testDate).getTime() - new Date(a.testDate).getTime()
      );
  }, [airCases.cases, partnerAuth.currentPartner]);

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

  const handleZoomImage = (url: string, title: string) => {
    setZoomedImage({ url, title });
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

  const handleClickAdd = () => {
    setEditingCase(null);
    if (partnerAuth.isAuthenticated) {
      setShowAddModal(true);
      return;
    }
    setPendingAddAfterAuth(true);
    setAuthPromptNotice('請先登入或註冊夥伴帳號，即可發布實測紀錄');
    setAuthInitialTab(
      partnerAuth.hasRegisteredAccounts() ? 'login' : 'register'
    );
    setShowAuthModal(true);
  };

  const handleOpenAuthFromSettings = (tab: AuthTab) => {
    setPendingAddAfterAuth(false);
    setAuthPromptNotice('');
    setAuthInitialTab(tab);
    setShowAuthModal(true);
  };

  const handleCopyShareLink = async (partnerId: string) => {
    const shareUrl = `${window.location.origin}/${partnerId}`;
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

  const settingsNode = showSettingsModal && (
    <SettingsModal
      viewportMode={viewport.viewportMode}
      mobileOrientation={viewport.mobileOrientation}
      isContainedInFrame={isFrameVisible}
      cloudReady={airCases.cloudReady}
      currentPartner={partnerAuth.currentPartner}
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
        await partnerAuth.logout();
        setShowMyReportsModal(false);
        if (prevId && urlPartnerId === prevId) {
          syncBrowserUrlPartnerId(null);
          setUrlPartnerId(null);
          setSharedPartnerContact(null);
        }
        showToast('👋 已登出夥伴帳號');
      }}
      onSelectViewport={(mode) => {
        viewport.selectViewport(mode);
        setFilterPopoverOpen(false);
      }}
      onToggleMobileOrientation={viewport.toggleMobileOrientation}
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
        setShowAuthModal(false);
        setAuthPromptNotice('');
        syncBrowserUrlPartnerId(profile.partnerId);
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
        }
      }}
      onClose={() => {
        setShowAuthModal(false);
        setPendingAddAfterAuth(false);
        setAuthPromptNotice('');
      }}
    />
  );

  const floatingActionsNode = (
    <div
      className={`${
        isFrameVisible ? 'absolute' : 'fixed'
      } bottom-3 right-3 z-30 flex flex-col items-center gap-2`}
    >
      {activeLineContact?.lineUrl && (
        <a
          href={activeLineContact.lineUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`加入 ${activeLineContact.name} 的 LINE 好友`}
          title={`加入 ${activeLineContact.name} LINE 好友`}
          className="w-11 h-11 rounded-full bg-[#06C755] hover:bg-[#05b34c] active:scale-95 text-white shadow-lg shadow-emerald-950/25 flex items-center justify-center transition"
        >
          <LineBrandIcon className="w-6 h-6" />
        </a>
      )}

      <button
        type="button"
        onClick={handleClickAdd}
        aria-label="新增實測回報"
        title="新增實測回報"
        className="w-11 h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-lg shadow-emerald-950/25 flex items-center justify-center transition"
      >
        <Plus className="w-5 h-5 stroke-[2.75]" />
      </button>

      <button
        type="button"
        onClick={() => setShowSettingsModal(true)}
        aria-label="開啟設定"
        title="顯示與系統設定"
        className="w-11 h-11 rounded-full bg-slate-900 hover:bg-slate-800 active:scale-95 text-white shadow-lg shadow-slate-950/30 border border-slate-700/70 flex items-center justify-center transition"
      >
        <Settings className="w-5 h-5" />
      </button>
    </div>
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
          {viewport.showPortraitOverlay && (
            <PortraitOverlay
              onActivateLandscape={viewport.activateLandscape}
              onBypassPortrait={() => viewport.setBypassPortrait(true)}
            />
          )}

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
            <AppHeader
              isCompactDevice={viewport.isCompactDevice}
              filterPopoverOpen={filterPopoverOpen}
              activeFilterCount={airCases.activeFilterCount}
              forceLandscape={viewport.forceLandscape}
              currentPartner={partnerAuth.currentPartner}
              myReportCount={myUploadedCases.length}
              onOpenMyReports={() => setShowMyReportsModal(true)}
              onToggleFilterPopover={() => setFilterPopoverOpen((prev) => !prev)}
              onExitLandscape={viewport.exitLandscape}
              filterPopoverSlot={
                viewport.isCompactDevice &&
                filterPopoverOpen && (
                  <FilterPopover
                    selectedLocation={airCases.selectedLocation}
                    locationOptions={airCases.dynamicLocationOptions}
                    sortBy={airCases.sortBy}
                    activePill={airCases.activePill}
                    activeFilterCount={airCases.activeFilterCount}
                    filterPills={airCases.filterPills}
                    onSelectLocation={airCases.setSelectedLocation}
                    onChangeSortBy={airCases.setSortBy}
                    onSelectPill={airCases.setActivePill}
                    onResetFilters={airCases.resetFilters}
                    onClose={() => setFilterPopoverOpen(false)}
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
                  sortBy={airCases.sortBy}
                  activePill={airCases.activePill}
                  activeFilterCount={airCases.activeFilterCount}
                  filterPills={airCases.filterPills}
                  onSelectLocation={airCases.setSelectedLocation}
                  onChangeSortBy={airCases.setSortBy}
                  onSelectPill={airCases.setActivePill}
                  onResetFilters={airCases.resetFilters}
                />
              )}

              <main className="flex-1 h-full overflow-y-auto snap-y snap-mandatory p-3 sm:p-4 bg-slate-100">
                {airCases.filteredAndSortedCases.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200 p-8 text-center">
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
                  </div>
                ) : (
                  <div className="h-full flex flex-col gap-4 max-w-6xl mx-auto">
                    {airCases.filteredAndSortedCases.map((item) => {
                      const isOwner = Boolean(
                        partnerAuth.currentPartner &&
                          item.reporter?.partnerId ===
                            partnerAuth.currentPartner.partnerId
                      );
                      return (
                        <CaseCard
                          key={item.id}
                          item={item}
                          isSwapped={Boolean(swappedCards[item.id])}
                          canManage={!item.isDefaultSample && isOwner}
                          onToggleSwap={handleToggleSwap}
                          onOpenLightbox={handleOpenLightbox}
                          onOpenNote={(target) => setNoteCase(target)}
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

            {isFrameVisible && floatingActionsNode}
            {isFrameVisible && myReportsNode}
            {isFrameVisible && lightboxNode}
            {isFrameVisible && noteNode}
            {isFrameVisible && settingsNode}
            {isFrameVisible && authNode}
          </div>
        </div>
      </div>

      {!isFrameVisible && floatingActionsNode}
      {!isFrameVisible && myReportsNode}
      {!isFrameVisible && lightboxNode}
      {!isFrameVisible && noteNode}
      {!isFrameVisible && settingsNode}
      {!isFrameVisible && authNode}

      {showAddModal && (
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
      )}

      {zoomedImage && (
        <ImagePreviewModal
          imageUrl={zoomedImage.url}
          title={zoomedImage.title}
          onClose={() => setZoomedImage(null)}
        />
      )}
    </div>
  );
}
