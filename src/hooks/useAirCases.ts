import { useCallback, useEffect, useMemo, useState } from 'react';
import { AIR_QUALITY_THRESHOLDS, STORAGE_KEY } from '../constants/airQuality';
import { INITIAL_CASES } from '../data/initialCases';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  createCloudCase,
  deleteCloudCase,
  fetchCloudCases,
  updateCloudCase
} from '../services/caseService';
import type {
  AirPurifierCase,
  FilterPillId,
  SortOption,
  TestScenario
} from '../types/case';
import {
  computeDatabaseStats,
  deriveCaseSummary,
  formatLocation
} from '../utils/caseHelpers';

/** 暫時隱藏所有示範假資料；若日後要恢復顯示改回 true 即可 */
export const SHOW_SAMPLE_CASES = false;

const SAMPLE_CASE_IDS = new Set(INITIAL_CASES.map((item) => item.id));

const isSampleCase = (item: AirPurifierCase): boolean =>
  Boolean(item.isDefaultSample || SAMPLE_CASE_IDS.has(item.id));

const filterVisibleCases = (list: AirPurifierCase[]): AirPurifierCase[] =>
  SHOW_SAMPLE_CASES ? list : list.filter((item) => !isSampleCase(item));

const loadStoredCases = (): AirPurifierCase[] => {
  if (typeof window === 'undefined') {
    return SHOW_SAMPLE_CASES ? INITIAL_CASES : [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SHOW_SAMPLE_CASES ? INITIAL_CASES : [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return filterVisibleCases(parsed as AirPurifierCase[]);
    }
  } catch {
    // 忽略損壞的 localStorage 資料並回退至預設資料庫
  }
  return SHOW_SAMPLE_CASES ? INITIAL_CASES : [];
};

const mergeCloudAndSampleCases = (
  cloudCases: AirPurifierCase[]
): AirPurifierCase[] => {
  if (!SHOW_SAMPLE_CASES) {
    return filterVisibleCases(cloudCases);
  }
  const seenIds = new Set(cloudCases.map((c) => c.id));
  const remainingSamples = INITIAL_CASES.filter((s) => !seenIds.has(s.id));
  return [...cloudCases, ...remainingSamples];
};

export function useAirCases() {
  const [cases, setCases] = useState<AirPurifierCase[]>(loadStoredCases);
  const [cloudReady, setCloudReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(isSupabaseConfigured);
  const [selectedLocation, setSelectedLocation] = useState('全部地區');
  const [selectedScenario, setSelectedScenario] = useState<'all' | TestScenario>(
    'all'
  );
  const [activePill, setActivePill] = useState<FilterPillId>('all');
  const [sortBy, setSortBy] = useState<SortOption>('pm_desc');

  useEffect(() => {
    let active = true;
    fetchCloudCases()
      .then(({ cases: cloudCases, schemaReady }) => {
        if (!active) return;
        setCloudReady(schemaReady);
        if (schemaReady) {
          setCases(mergeCloudAndSampleCases(cloudCases));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsSyncingCloud(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      // localStorage 空間不足時靜默忽略
    }
  }, [cases]);

  const addCase = useCallback(
    async (newCase: AirPurifierCase) => {
      const saved = cloudReady ? await createCloudCase(newCase) : newCase;
      setCases((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      setSelectedLocation('全部地區');
      setSelectedScenario('all');
      setActivePill('all');
      return saved;
    },
    [cloudReady]
  );

  const updateCase = useCallback(
    async (updatedCase: AirPurifierCase) => {
      const saved = cloudReady ? await updateCloudCase(updatedCase) : updatedCase;
      setCases((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
      return saved;
    },
    [cloudReady]
  );

  const deleteCase = useCallback(
    async (id: string) => {
      if (cloudReady) {
        const deleted = await deleteCloudCase(id);
        if (!deleted) {
          throw new Error('找不到此案例或無刪除權限');
        }
      }
      setCases((prev) => prev.filter((item) => item.id !== id));
    },
    [cloudReady]
  );

  const resetToDefaultCases = useCallback(() => {
    setCases(SHOW_SAMPLE_CASES ? INITIAL_CASES : []);
    setSelectedLocation('全部地區');
    setSelectedScenario('all');
    setActivePill('all');
  }, []);

  const resetFilters = useCallback(() => {
    setSelectedLocation('全部地區');
    setSelectedScenario('all');
    setActivePill('all');
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedLocation !== '全部地區') count += 1;
    if (selectedScenario !== 'all') count += 1;
    if (activePill !== 'all') count += 1;
    return count;
  }, [selectedLocation, selectedScenario, activePill]);

  const dynamicLocationOptions = useMemo(() => {
    const set = new Set<string>(['全部地區']);
    cases.forEach((c) => set.add(formatLocation(c.location)));
    return Array.from(set);
  }, [cases]);

  const filterPills = useMemo<
    Array<{ id: FilterPillId; label: string; count: number }>
  >(
    () => [
      { id: 'all', label: '全部案例', count: cases.length },
      {
        id: 'pm_high',
        label: '🚨 PM0.3 破萬重災',
        count: cases.filter((c) => {
          const { beforePm03 } = deriveCaseSummary(c);
          return (
            beforePm03 !== null &&
            beforePm03 >= AIR_QUALITY_THRESHOLDS.pm03HighAlert
          );
        }).length
      },
      {
        id: 'odor',
        label: '🤢 出風口有酸味/霉味',
        count: cases.filter((c) => c.flags.hasOdor).length
      },
      {
        id: 'new_filter',
        label: '🆕 剛換新濾網仍超標',
        count: cases.filter((c) => c.flags.filterIsNew).length
      },
      {
        id: 'taichung',
        label: '📍 台中市',
        count: cases.filter((c) => c.location.city === '台中市').length
      }
    ],
    [cases]
  );

  const filteredAndSortedCases = useMemo(() => {
    return cases
      .filter((item) => {
        if (
          selectedLocation !== '全部地區' &&
          formatLocation(item.location) !== selectedLocation
        ) {
          return false;
        }
        if (
          selectedScenario !== 'all' &&
          item.scenario !== selectedScenario
        ) {
          return false;
        }
        const summary = deriveCaseSummary(item);
        if (
          activePill === 'pm_high' &&
          (summary.beforePm03 === null ||
            summary.beforePm03 < AIR_QUALITY_THRESHOLDS.pm03HighAlert)
        ) {
          return false;
        }
        if (activePill === 'odor' && !item.flags.hasOdor) return false;
        if (activePill === 'new_filter' && !item.flags.filterIsNew) {
          return false;
        }
        if (activePill === 'taichung' && item.location.city !== '台中市') {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const summaryA = deriveCaseSummary(a);
        const summaryB = deriveCaseSummary(b);
        if (sortBy === 'pm_desc') {
          return (summaryB.beforePm03 ?? -1) - (summaryA.beforePm03 ?? -1);
        }
        if (sortBy === 'form_desc') {
          return (
            (summaryB.beforeFormaldehyde ?? -1) -
            (summaryA.beforeFormaldehyde ?? -1)
          );
        }
        return (
          new Date(b.testDate).getTime() - new Date(a.testDate).getTime()
        );
      });
  }, [cases, selectedLocation, selectedScenario, activePill, sortBy]);

  const databaseStats = useMemo(() => computeDatabaseStats(cases), [cases]);

  return {
    cases,
    cloudReady,
    isSyncingCloud,
    showSampleCases: SHOW_SAMPLE_CASES,
    selectedLocation,
    setSelectedLocation,
    selectedScenario,
    setSelectedScenario,
    activePill,
    setActivePill,
    sortBy,
    setSortBy,
    activeFilterCount,
    dynamicLocationOptions,
    filterPills,
    filteredAndSortedCases,
    databaseStats,
    addCase,
    updateCase,
    deleteCase,
    resetToDefaultCases,
    resetFilters
  };
}
