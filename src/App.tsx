import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, Settings } from 'lucide-react';
import { AppHeader } from './components/AppHeader';
import { AuthModal, type AuthTab } from './components/AuthModal';
import { CaseCard } from './components/CaseCard';
import { ComparisonLightbox } from './components/ComparisonLightbox';
import { FilterPopover } from './components/FilterPopover';
import { FilterSidebar } from './components/FilterSidebar';
import { MyReportsModal } from './components/MyReportsModal';
import { PortraitOverlay } from './components/PortraitOverlay';
import { ReportModal } from './components/ReportModal';
import { SettingsModal } from './components/SettingsModal';
import { useAirCases } from './hooks/useAirCases';
import { usePartnerAuth } from './hooks/usePartnerAuth';
import { useToast } from './hooks/useToast';
import { useViewportSimulation } from './hooks/useViewportSimulation';
import type { AirPurifierCase, EvidenceTab } from './types/case';
import { getFirstAvailableTab } from './utils/caseHelpers';

export default function App() {
  const { toastMessage, showToast } = useToast();
  const viewport = useViewportSimulation(showToast);
  const airCases = useAirCases();
  const partnerAuth = usePartnerAuth();

  const [swappedCards, setSwappedCards] = useState<Record<string, boolean>>({});
  const [lightboxCase, setLightboxCase] = useState<AirPurifierCase | null>(null);
  const [lightboxTab, setLightboxTab] = useState<EvidenceTab>('pm25_hcho');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCase, setEditingCase] = useState<AirPurifierCase | null>(null);
  const [showMyReportsModal, setShowMyReportsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<AuthTab>('register');
  const [authPromptNotice, setAuthPromptNotice] = useState('');
  const [pendingAddAfterAuth, setPendingAddAfterAuth] = useState(false);
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false);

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
      onClose={() => setLightboxCase(null)}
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
      onLogout={async () => {
        await partnerAuth.logout();
        setShowMyReportsModal(false);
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
            {isFrameVisible && settingsNode}
            {isFrameVisible && authNode}
          </div>
        </div>
      </div>

      {!isFrameVisible && floatingActionsNode}
      {!isFrameVisible && myReportsNode}
      {!isFrameVisible && lightboxNode}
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
              setShowAddModal(false);
              setEditingCase(null);
              showToast('✅ 已更新實測案例內容');
            } else {
              await airCases.addCase(saved);
              setShowAddModal(false);
              showToast('✅ 已發布多階段實測案例！可點擊「🔍 放大對比」檢視分頁');
            }
          }}
          onNotify={showToast}
          onClose={() => {
            setShowAddModal(false);
            setEditingCase(null);
          }}
        />
      )}
    </div>
  );
}
