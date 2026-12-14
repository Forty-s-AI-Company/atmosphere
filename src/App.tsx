import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { AuthModal, type AuthTab } from './components/AuthModal';
import { CaseCard } from './components/CaseCard';
import { CaseNoteModal } from './components/CaseNoteModal';
import { ComparisonLightbox } from './components/ComparisonLightbox';
import { FilterPopover } from './components/FilterPopover';
import { FilterSidebar } from './components/FilterSidebar';
import { HeaderMenuPopover } from './components/HeaderMenuPopover';
import { ImagePreviewModal } from './components/ImagePreviewModal';
import { MyReportsModal } from './components/MyReportsModal';
import { ReportModal } from './components/ReportModal';
import { SettingsModal } from './components/SettingsModal';
import { SharePosterModal } from './components/SharePosterModal';
import { useAirCases } from './hooks/useAirCases';
import { usePartnerAuth } from './hooks/usePartnerAuth';
import { useToast } from './hooks/useToast';
import { useViewportSimulation } from './hooks/useViewportSimulation';
import {
  fetchPartnerContact,
  normalizePartnerId
} from './services/authService';
import type { CaseReporter } from './types/auth';
import type {
  AirPurifierCase,
  EvidenceTab,
  ImageGalleryTarget
} from './types/case';
import { getFirstAvailableTab } from './utils/caseHelpers';
import { blurActiveElement } from './utils/domHelpers';

const GUEST_SESSION_KEY = 'air_purifier_guest_acknowledged_v1';
const INITIAL_AUTH_NOTICE =
  '歡迎進入空氣清淨機實測資料庫！請登入夥伴帳號以使用完整功能，或點選下方「訪客瀏覽」直接觀看實測紀錄';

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
    return (
      !partnerAuth.currentPartner &&
      !window.sessionStorage.getItem(GUEST_SESSION_KEY)
    );
  });
  const [authInitialTab, setAuthInitialTab] = useState<AuthTab>('login');
  const [authPromptNotice, setAuthPromptNotice] = useState(() => {
    if (typeof window === 'undefined') return '';
    return !partnerAuth.currentPartner &&
      !window.sessionStorage.getItem(GUEST_SESSION_KEY)
      ? INITIAL_AUTH_NOTICE
      : '';
  });
  const [pendingAddAfterAuth, setPendingAddAfterAuth] = useState(false);
  const [pendingNoteCaseAfterAuth, setPendingNoteCaseAfterAuth] =
    useState<AirPurifierCase | null>(null);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // 若未登入且尚未於本次工作階段點選訪客瀏覽，提醒夥伴登入或選擇訪客身分
  useEffect(() => {
    if (partnerAuth.currentPartner) return;
    if (
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(GUEST_SESSION_KEY)
    ) {
      return;
    }
    setAuthInitialTab('login');
    setAuthPromptNotice(INITIAL_AUTH_NOTICE);
    setShowAuthModal(true);
  }, [partnerAuth.currentPartner]);

  // 裝置預覽模式僅限系統管理員；一般帳號與訪客自動維持原生自適應排版
  useEffect(() => {
    if (!partnerAuth.isAdmin && viewport.viewportMode !== 'auto') {
      viewport.selectViewport('auto');
    }
  }, [partnerAuth.isAdmin, viewport]);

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
    setAuthPromptNotice('請先登入夥伴帳號，即可查看現場筆記與詳細時間紀錄');
    setShowAuthModal(true);
  };

  const handleContinueAsGuest = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(GUEST_SESSION_KEY, '1');
    }
    setShowAuthModal(false);
    setPendingAddAfterAuth(false);
    setPendingNoteCaseAfterAuth(null);
    setAuthPromptNotice('');
    showToast('👀 目前為訪客瀏覽模式（部分功能需登入夥伴帳號）');
  };

  const handleClickAdd = () => {
    setEditingCase(null);
    if (partnerAuth.isAuthenticated) {
      setShowAddModal(true);
      return;
    }
    setPendingNoteCaseAfterAuth(null);
    setPendingAddAfterAuth(true);
    setAuthPromptNotice('請先登入或註冊夥伴帳號，即可發布實測紀錄');
    setAuthInitialTab(
      partnerAuth.hasRegisteredAccounts() ? 'login' : 'register'
    );
    setShowAuthModal(true);
  };

  const handleOpenAuthFromSettings = (tab: AuthTab) => {
    setPendingAddAfterAuth(false);
    setPendingNoteCaseAfterAuth(null);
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
        await partnerAuth.logout();
        setShowMyReportsModal(false);
        if (prevId && urlPartnerId === prevId) {
          syncBrowserUrlPartnerId(null);
          setUrlPartnerId(null);
          setSharedPartnerContact(null);
        }
        showToast('👋 已登出夥伴帳號，目前切換為訪客瀏覽模式');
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
        setPendingAddAfterAuth(false);
        setPendingNoteCaseAfterAuth(null);
        setAuthPromptNotice('');
      }}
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
            <AppHeader
              menuOpen={menuOpen}
              hasLineContact={Boolean(activeLineContact?.lineUrl)}
              activeFilterCount={airCases.activeFilterCount}
              forceLandscape={viewport.forceLandscape}
              onToggleMenu={() => {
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

            {isFrameVisible && myReportsNode}
            {isFrameVisible && lightboxNode}
            {isFrameVisible && noteNode}
            {isFrameVisible && sharePosterNode}
            {isFrameVisible && settingsNode}
            {isFrameVisible && authNode}
          </div>
        </div>
      </div>

      {!isFrameVisible && myReportsNode}
      {!isFrameVisible && lightboxNode}
      {!isFrameVisible && noteNode}
      {!isFrameVisible && sharePosterNode}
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
