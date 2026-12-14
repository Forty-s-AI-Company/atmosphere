export type DatabaseModuleId = 'air' | 'bp' | 'weight';

export type ModuleCategoryId = 'air_group' | 'nutrition_group';

export interface DatabaseModuleMeta {
  id: DatabaseModuleId;
  categoryId: ModuleCategoryId;
  categoryLabel: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  authNotice: string;
  partnerFeatures: string[];
  guestFeatures: string[];
  statusLabel: string;
  isLiveDatabase: boolean;
}

export const DATABASE_MODULES: Record<DatabaseModuleId, DatabaseModuleMeta> = {
  air: {
    id: 'air',
    categoryId: 'air_group',
    categoryLabel: '空氣環境',
    title: '空氣品質',
    shortTitle: '空氣品質檢測+',
    subtitle: 'PM2.5・PM0.3・甲醛・逸新濾網實測對比',
    authNotice:
      '請登入夥伴帳號以使用完整功能，或點選下方「訪客瀏覽」直接觀看',
    partnerFeatures: ['上傳實測、圖片模糊、現場筆記、編輯管理'],
    guestFeatures: ['僅可觀看公開數據與照片'],
    statusLabel: '已上線',
    isLiveDatabase: true
  },
  bp: {
    id: 'bp',
    categoryId: 'nutrition_group',
    categoryLabel: '營養健康',
    title: '高血壓',
    shortTitle: '高血壓',
    subtitle: '收縮壓・舒張壓追蹤紀錄',
    authNotice:
      '請登入夥伴帳號以使用完整功能，或點選下方「訪客瀏覽」',
    partnerFeatures: ['上傳紀錄與自動人體模糊'],
    guestFeatures: ['僅可瀏覽公開範例'],
    statusLabel: '管理員',
    isLiveDatabase: false
  },
  weight: {
    id: 'weight',
    categoryId: 'nutrition_group',
    categoryLabel: '營養健康',
    title: '體態管理',
    shortTitle: '體態管理',
    subtitle: '體重・體脂・體態變化紀錄',
    authNotice:
      '請登入夥伴帳號以使用完整功能，或點選下方「訪客瀏覽」',
    partnerFeatures: ['上傳照片與自動人體模糊'],
    guestFeatures: ['僅可瀏覽公開範例'],
    statusLabel: '管理員',
    isLiveDatabase: false
  }
};

export const MODULE_LIST: DatabaseModuleMeta[] = [
  DATABASE_MODULES.air,
  DATABASE_MODULES.bp,
  DATABASE_MODULES.weight
];
