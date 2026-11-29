import type { PromoTone, SupportedLanguage } from '@/lib/types/domain';

export const LANGUAGE_META: Record<
  SupportedLanguage,
  { label: string; nativeLabel: string; short: string }
> = {
  en: { label: 'English', nativeLabel: 'English', short: 'EN' },
  hi: { label: 'Hindi', nativeLabel: 'हिन्दी', short: 'HI' },
  mr: { label: 'Marathi', nativeLabel: 'मराठी', short: 'MR' },
};

export const TONE_META: Record<
  PromoTone,
  {
    label: string;
    description: string;
    hiLabel: string;
    mrLabel: string;
  }
> = {
  friendly: {
    label: 'Friendly',
    hiLabel: 'दोस्ताना (Friendly)',
    mrLabel: 'मैत्रीपूर्ण (Friendly)',
    description: 'Warm neighborhood greeting',
  },
  urgent: {
    label: 'Urgent',
    hiLabel: 'तुरंत क्लीयरेंस (Urgent)',
    mrLabel: 'तातडीचे क्लिअरन्स (Urgent)',
    description: 'Limited-stock / today-only push',
  },
  festive: {
    label: 'Festive',
    hiLabel: 'त्योहार स्पेशल (Festive)',
    mrLabel: 'सण विशेष (Festive)',
    description: 'Celebration & family combo vibe',
  },
  formal: {
    label: 'Formal',
    hiLabel: 'आधिकारिक (Formal)',
    mrLabel: 'अधिकृत (Formal)',
    description: 'Clear, structured store notice',
  },
  professional: {
    label: 'Professional',
    hiLabel: 'व्यावसायिक (Professional)',
    mrLabel: 'व्यावसायिक (Professional)',
    description: 'Crisp, trustworthy store update',
  },
  attractive: {
    label: 'Attractive',
    hiLabel: 'आकर्षक ऑफर (Attractive)',
    mrLabel: 'आकर्षक ऑफर (Attractive)',
    description: 'Offer-led value highlight',
  },
  local: {
    label: 'Local & Conversational',
    hiLabel: 'देसी दुकान अंदाज़ (Local)',
    mrLabel: 'स्थानिक दुकान शैली (Local)',
    description: 'Desi dukaan-style personal connect',
  },
};

export interface UIStrings {
  navDashboard: string;
  navInventory: string;
  navIntelligence: string;
  navPromos: string;
  navAnalytics: string;
  navSettings: string;
  activeStore: string;
  demoNotice: string;
  resetDemo: string;
  signInRegister: string;
  dashboardTitle: string;
  inventoryTitle: string;
  inventorySubtitle: string;
  intelligenceTitle: string;
  intelligenceSubtitle: string;
  promosTitle: string;
  promosSubtitle: string;
  analyticsTitle: string;
  analyticsSubtitle: string;
  settingsTitle: string;
  settingsSubtitle: string;
  tagline: string;
  addProduct: string;
  runAnalysis: string;
  analyzing: string;
  generatePromo: string;
  kpiTotalProducts: string;
  kpiStockValuation: string;
  kpiExpiringOverstock: string;
  kpiRestockAlerts: string;
  clearanceOpportunities: string;
  restockRecommendations: string;
  categoryValuation: string;
  stockHealth: string;
  recentActivities: string;
  storeHealthScore: string;
  quickActions: string;
  smartBundlesTitle: string;
  viewAll: string;
  details: string;
  bulkPaste: string;
  csvImport: string;
  csvExport: string;
  googleSheets: string;
  searchPlaceholder: string;
  allCategories: string;
  allStatuses: string;
  colProduct: string;
  colCategory: string;
  colQty: string;
  colPrice: string;
  colDate: string;
  colStatus: string;
  colActions: string;
  statusHealthy: string;
  statusNearExpiry: string;
  statusExpired: string;
  statusLowStock: string;
  statusOverstocked: string;
  triageClearance: string;
  triageRestock: string;
  triageBundling: string;
  scanBill: string;
  // Extended workspace labels
  alertCenterTitle: string;
  noActiveAlerts: string;
  takeActionArrow: string;
  markRead: string;
  accountGoogle: string;
  accountLocal: string;
  accountDemo: string;
  signOut: string;
  askVyapaarAi: string;
  aiAdvisorTitle: string;
  liveStoreContext: string;
  // Dashboard extended
  panVerified: string;
  totalUnitsOnShelf: string;
  recoveryPotential: string;
  expiringLabel: string;
  overstockedLabel: string;
  skusBelowThreshold: string;
  playbookTitle: string;
  geminiAiActive: string;
  engineActive: string;
  step1Clearance: string;
  step2Reorder: string;
  step3Bundles: string;
  promotePrefix: string;
  expiringItemsFallback: string;
  supplierOrdersQueued: string;
  readyComboOffers: string;
  healthySkusLabel: string;
  needActionLabel: string;
  healthGood: string;
  healthAct: string;
  noUrgentClearance: string;
  promoOffShort: string;
  actionLabel: string;
  aboveMinThresholds: string;
  leftSuffix: string;
  unitsLabel: string;
  estPrefix: string;
  buildOwnBundle: string;
  offerPrefix: string;
  offSuffix: string;
  noRecentActivities: string;
  // Intelligence extended
  exactMathTitle: string;
  exactMathDesc: string;
  geminiConnected: string;
  clearanceSectionDesc: string;
  restockSectionDesc: string;
  bundlingSectionDesc: string;
  noClearanceMsg: string;
  noRestockMsg: string;
  noBundlingMsg: string;
  recommendedActionLabel: string;
  aiInsightSource: string;
  ruleEngineSource: string;
  suggestOffPrefix: string;
  estRecoveryLabel: string;
  quarantineDoNotSell: string;
  launchClearancePromo: string;
  currentCol: string;
  minSafeCol: string;
  reorderCol: string;
  estReorderBudget: string;
  aiComboBadge: string;
  promoteThisBundle: string;
  // Inventory extended
  sortByDate: string;
  sortByName: string;
  sortByQty: string;
  sortByPrice: string;
  showingLabel: string;
  itemsWord: string;
  filteredStockValue: string;
  exportingLabel: string;
  emptyInventoryMsg: string;
  minPrefix: string;
  // Analytics & Charts extended
  totalInventoryValue: string;
  totalUnitsTitle: string;
  clearanceRecoveryEst: string;
  activeCategoriesLabel: string;
  categoryValuationChartTitle: string;
  expiryHorizonTitle: string;
  stockLevelDistTitle: string;
  categoryBreakdownTitle: string;
  colSkus: string;
  colUnits: string;
  colValuation: string;
  dataIntegrityTitle: string;
  dataIntegrityDesc: string;
  noCategoryData: string;
  addProductsHealth: string;
  // Promos extended
  choosePromoteTitle: string;
  singleItemTab: string;
  storeBundlesTab: string;
  ownBundleTab: string;
  selectProductLabel: string;
  selectBundleLabel: string;
  promoTypeLabel: string;
  promoTypeClearance: string;
  promoTypeBundle: string;
  promoTypeRestock: string;
  promoTypeFestival: string;
  marketingToneLabel: string;
  discountPercentLabel: string;
  languageFieldLabel: string;
  includeMapsLabel: string;
  generatingPromo: string;
  regeneratePromo: string;
  promoEmptyTitle: string;
  promoEmptyDesc: string;
  // Settings extended
  storeDetailsTitle: string;
  taxIdVerifiedBadge: string;
  bizNameLabel: string;
  storeCatLabel: string;
  ownerNameLabel: string;
  shopLocationLabel: string;
  phoneLabel: string;
  prefLangLabel: string;
  storeCurrencyLabel: string;
  gstinPanCheckTitle: string;
  panCardBtn: string;
  checkValidityBtn: string;
  checkingBtn: string;
  viewShopMaps: string;
  saveStoreProfile: string;
  savingBtn: string;
  merchantAccountTitle: string;
  verifiedStoreBadge: string;
  demoPreviewBadge: string;
  demoPreviewDesc: string;
  createStoreAccount: string;
  signInBtn: string;
  sheetsBackupTitle: string;
  connectedBadge: string;
  optionalBadge: string;
  sheetsBackupDesc: string;
  csvExportSettingsHint: string;
  assistantCardTitle: string;
  activeBadge: string;
  assistantCardDesc: string;
  // Counter Sale & Quick Restock
  counterSaleBtn: string;
  counterModalTitle: string;
  counterModalSubtitle: string;
  sellActionTab: string;
  restockActionTab: string;
  selectItemField: string;
  qtyChangeLabel: string;
  currentShelfLabel: string;
  afterUpdateLabel: string;
  lowStockWarningPreview: string;
  recordSaleConfirm: string;
  addRestockConfirm: string;
  cancelBtn: string;
  quickSellTooltip: string;
  quickRestockTooltip: string;
}

export const UI_STRINGS: Record<SupportedLanguage, UIStrings> = {
  en: {
    navDashboard: 'Dashboard',
    navInventory: 'Inventory',
    navIntelligence: 'AI Stock Triage',
    navPromos: 'Promo Studio',
    navAnalytics: 'Analytics',
    navSettings: 'Store & Services',
    activeStore: 'Active Store',
    demoNotice: 'Demo Sandbox Active — Isolated sample store data.',
    resetDemo: 'Reset Demo Data',
    signInRegister: 'Sign In / Register',
    dashboardTitle: 'Smart Business Dashboard',
    inventoryTitle: 'Inventory Register',
    inventorySubtitle: 'Manage stock, validate Indian dates & pricing, import CSV, and sync to Sheets.',
    intelligenceTitle: 'AI-Powered Stock Triage & Bundling',
    intelligenceSubtitle: 'Actionable clearance priorities, restock thresholds, and smart combo recommendations.',
    promosTitle: 'Hyperlocal AI Promo & Poster Studio',
    promosSubtitle: 'Promote single items, store bundles, or build your own combo with print-ready posters.',
    analyticsTitle: 'Business & Inventory Analytics',
    analyticsSubtitle: 'Every rupee metric and chart below is computed directly from your live inventory.',
    settingsTitle: 'Store Profile & Connected Services',
    settingsSubtitle: 'Manage your shop details, GSTIN / PAN business verification, and Google Sheets backup.',
    tagline: 'SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!',
    addProduct: 'Add Product',
    runAnalysis: 'Run Stock Triage',
    analyzing: 'Analyzing...',
    generatePromo: 'Generate Promo & Poster',
    kpiTotalProducts: 'Total Products',
    kpiStockValuation: 'Stock Valuation',
    kpiExpiringOverstock: 'Expiring / Overstock',
    kpiRestockAlerts: 'Restock Alerts',
    clearanceOpportunities: 'Clearance Opportunities',
    restockRecommendations: 'Restocking Recommendations',
    categoryValuation: 'Category Valuation',
    stockHealth: 'Stock Health Distribution',
    recentActivities: 'Recent Store Activities',
    storeHealthScore: 'Store Stock Health',
    quickActions: 'Quick Counter Shortcuts',
    smartBundlesTitle: 'Ready Smart Bundles',
    viewAll: 'View all',
    details: 'Details',
    bulkPaste: 'Bulk Paste',
    csvImport: 'CSV Import',
    csvExport: 'CSV Export',
    googleSheets: 'Google Sheets',
    searchPlaceholder: 'Search product name or category...',
    allCategories: 'All Categories',
    allStatuses: 'All Statuses',
    colProduct: 'Product',
    colCategory: 'Category',
    colQty: 'Qty (Min)',
    colPrice: 'Unit Price',
    colDate: 'Date',
    colStatus: 'Status',
    colActions: 'Actions',
    statusHealthy: 'Healthy',
    statusNearExpiry: 'Near Expiry',
    statusExpired: 'Expired',
    statusLowStock: 'Low Stock',
    statusOverstocked: 'Overstocked',
    triageClearance: '1. Urgent Clearance',
    triageRestock: '2. Restock Alerts',
    triageBundling: '3. Smart Bundling Combos',
    scanBill: 'Scan Bill / Label',
    alertCenterTitle: 'Alert & Notification Center',
    noActiveAlerts: 'No active alerts.',
    takeActionArrow: 'Take action →',
    markRead: 'Mark read',
    accountGoogle: 'Google Account',
    accountLocal: 'Merchant Account',
    accountDemo: 'Demo Mode',
    signOut: 'Sign out',
    askVyapaarAi: 'Ask Vyapaar AI',
    aiAdvisorTitle: 'SmartVyapaar AI Advisor',
    liveStoreContext: 'Live Store Context',
    panVerified: 'PAN Verified',
    totalUnitsOnShelf: 'total units on shelf',
    recoveryPotential: 'Recovery potential:',
    expiringLabel: 'expiring',
    overstockedLabel: 'overstocked',
    skusBelowThreshold: 'SKU(s) below min threshold',
    playbookTitle: 'SmartVyapaar Daily Action Playbook',
    geminiAiActive: 'Gemini AI Active',
    engineActive: 'SmartVyapaar Engine Active',
    step1Clearance: 'Step 1 • Clearance',
    step2Reorder: 'Step 2 • Reorder',
    step3Bundles: 'Step 3 • Bundles',
    promotePrefix: 'Promote',
    expiringItemsFallback: 'expiring items',
    supplierOrdersQueued: 'supplier order(s) queued',
    readyComboOffers: 'ready combo offer(s)',
    healthySkusLabel: 'healthy SKU(s)',
    needActionLabel: 'need action',
    healthGood: 'Good',
    healthAct: 'Act',
    noUrgentClearance: 'No urgent clearance items right now.',
    promoOffShort: 'Promo',
    actionLabel: 'Action',
    aboveMinThresholds: 'All items are above minimum thresholds.',
    leftSuffix: 'left',
    unitsLabel: 'units',
    estPrefix: 'Est.',
    buildOwnBundle: 'Build Own Bundle →',
    offerPrefix: 'Offer',
    offSuffix: 'OFF',
    noRecentActivities: 'No recent activities recorded.',
    exactMathTitle: 'Exact Math Guarantee:',
    exactMathDesc: 'Expiry days, thresholds, discounts, and reorder quantities are computed deterministically. Gemini enhances action advice & bundle pairing.',
    geminiConnected: 'Gemini AI Connected',
    clearanceSectionDesc: 'Near-expiry items, expired write-off checks, and overstocked SKUs needing fast sell-through.',
    restockSectionDesc: 'Items at or below safe minimum thresholds requiring supplier replenishment.',
    bundlingSectionDesc: 'High-converting pairings combining excess/near-expiry items with everyday customer favourites.',
    noClearanceMsg: 'No items currently require urgent clearance.',
    noRestockMsg: 'All products are stocked above their minimum thresholds.',
    noBundlingMsg: 'Add at least 2 products to generate smart combo recommendations.',
    recommendedActionLabel: 'Recommended Action',
    aiInsightSource: 'AI Insight',
    ruleEngineSource: 'Rule Engine',
    suggestOffPrefix: 'Suggest',
    estRecoveryLabel: 'Est. recovery:',
    quarantineDoNotSell: 'Quarantine / Do Not Sell',
    launchClearancePromo: 'Launch Clearance Promo',
    currentCol: 'Current',
    minSafeCol: 'Min Safe',
    reorderCol: 'Reorder',
    estReorderBudget: 'Estimated Reorder Budget:',
    aiComboBadge: 'AI Combo',
    promoteThisBundle: 'Promote This Bundle',
    sortByDate: 'Sort by Expiry / Restock Date',
    sortByName: 'Sort by Name (A–Z)',
    sortByQty: 'Sort by Quantity (Low–High)',
    sortByPrice: 'Sort by Price (High–Low)',
    showingLabel: 'Showing',
    itemsWord: 'item(s)',
    filteredStockValue: 'Filtered Stock Value:',
    exportingLabel: 'Exporting...',
    emptyInventoryMsg: 'No inventory items match the selected filter.',
    minPrefix: 'min:',
    totalInventoryValue: 'Total Inventory Value',
    totalUnitsTitle: 'Total Units',
    clearanceRecoveryEst: 'Clearance Recovery Est.',
    activeCategoriesLabel: 'Active Categories',
    categoryValuationChartTitle: 'Category-wise Inventory Valuation',
    expiryHorizonTitle: 'Expiry Horizon Distribution',
    stockLevelDistTitle: 'Stock Level Distribution',
    categoryBreakdownTitle: 'Category Breakdown Table',
    colSkus: 'SKUs',
    colUnits: 'Units',
    colValuation: 'Valuation',
    dataIntegrityTitle: 'Data Integrity Note:',
    dataIntegrityDesc: 'All rupee valuations and stock health counts above are calculated live from your current product register — no synthetic POS history is fabricated.',
    noCategoryData: 'No category data yet.',
    addProductsHealth: 'Add products to view stock health.',
    choosePromoteTitle: '1. Choose What to Promote',
    singleItemTab: 'Single Item',
    storeBundlesTab: 'Store Bundles',
    ownBundleTab: 'Own Bundle',
    selectProductLabel: 'Select Product',
    selectBundleLabel: 'Select Suggested or Saved Bundle',
    promoTypeLabel: 'Promotion Type',
    promoTypeClearance: 'Urgent Clearance',
    promoTypeBundle: 'Bundle Deal',
    promoTypeRestock: 'Fresh Restock',
    promoTypeFestival: 'Festive Offer',
    marketingToneLabel: 'Marketing Tone',
    discountPercentLabel: 'Discount Percentage',
    languageFieldLabel: 'Language',
    includeMapsLabel: 'Include Google Maps "Visit Shop" link in WhatsApp promo',
    generatingPromo: 'Generating Campaign & Poster...',
    regeneratePromo: 'Regenerate Promo & Poster',
    promoEmptyTitle: 'Ready to Build Your Promo & Counter Poster',
    promoEmptyDesc: 'Pick a single item, a saved bundle, or click Own Bundle to combine products from your shop and generate WhatsApp copy with a Google Maps shop link plus a print poster.',
    storeDetailsTitle: 'Store Details',
    taxIdVerifiedBadge: 'Tax ID Verified',
    bizNameLabel: 'Business / Shop Name *',
    storeCatLabel: 'Store Category *',
    ownerNameLabel: 'Owner Name *',
    shopLocationLabel: 'Shop Location (Area / City) *',
    phoneLabel: 'WhatsApp / Contact Number',
    prefLangLabel: 'Preferred Promo Language',
    storeCurrencyLabel: 'Store Currency',
    gstinPanCheckTitle: 'GSTIN / PAN Business Check',
    panCardBtn: 'PAN Card',
    checkValidityBtn: 'Check Validity',
    checkingBtn: 'Checking...',
    viewShopMaps: 'View Shop on Google Maps',
    saveStoreProfile: 'Save Store Profile',
    savingBtn: 'Saving...',
    merchantAccountTitle: 'Merchant Account',
    verifiedStoreBadge: 'Verified Store',
    demoPreviewBadge: 'Demo Preview',
    demoPreviewDesc: 'You are exploring the sample kirana workspace. Register your own shop or sign in to keep private stock records.',
    createStoreAccount: 'Create Store Account',
    signInBtn: 'Sign In',
    sheetsBackupTitle: 'Google Sheets Backup',
    connectedBadge: 'Connected',
    optionalBadge: 'Optional',
    sheetsBackupDesc: 'Export your daily stock register, INR valuations, and expiry alerts directly to a formatted Google Sheet to share with your CA or suppliers.',
    csvExportSettingsHint: 'Use CSV Export in the Inventory tab anytime for instant Excel & Sheets compatible downloads.',
    assistantCardTitle: 'SmartVyapaar Assistant',
    activeBadge: 'Active',
    assistantCardDesc: 'Automated near-expiry clearance alerts, low-stock reorder calculations, custom bundling, and English / हिन्दी / मराठी promotion generation are active for your store.',
    counterSaleBtn: 'Counter Sale / Restock',
    counterModalTitle: 'Counter Sale & Quick Restock',
    counterModalSubtitle: 'Update shelf stock in 1 click after offline shop sales or new supplier delivery.',
    sellActionTab: 'Record Sale (−)',
    restockActionTab: 'Quick Restock (+)',
    selectItemField: 'Select Product',
    qtyChangeLabel: 'Units Sold / Added',
    currentShelfLabel: 'On Shelf Now:',
    afterUpdateLabel: 'After Update:',
    lowStockWarningPreview: 'Low Stock alert will trigger automatically (at or below min threshold).',
    recordSaleConfirm: 'Confirm Sale & Update Stock',
    addRestockConfirm: 'Confirm Restock & Add Units',
    cancelBtn: 'Cancel',
    quickSellTooltip: 'Quick Counter Sale',
    quickRestockTooltip: 'Quick Restock',
  },
  hi: {
    navDashboard: 'डैशबोर्ड',
    navInventory: 'इन्वेंटरी रजिस्टर',
    navIntelligence: 'AI स्टॉक विश्लेषण',
    navPromos: 'प्रमोशन स्टूडियो',
    navAnalytics: 'बिज़नेस एनालिटिक्स',
    navSettings: 'दुकान और सेवाएं',
    activeStore: 'सक्रिय दुकान',
    demoNotice: 'डेमो सैंडबॉक्स सक्रिय — सैंपल दुकान डेटा।',
    resetDemo: 'डेमो रीसेट करें',
    signInRegister: 'लॉगिन / रजिस्टर',
    dashboardTitle: 'स्मार्ट बिज़नेस डैशबोर्ड',
    inventoryTitle: 'इन्वेंटरी रजिस्टर',
    inventorySubtitle: 'दैनिक स्टॉक जोड़ें, एक्सपायरी और कीमत जांचें, और CSV/शीट्स में एक्सपोर्ट करें।',
    intelligenceTitle: 'AI स्टॉक ट्रायएज और बंडलिंग',
    intelligenceSubtitle: 'एक्सपायरी क्लीयरेंस, रीस्टॉक अलर्ट और स्मार्ट कॉम्बो सुझाव।',
    promosTitle: 'हाइपरलोकल प्रमोशन और पोस्टर स्टूडियो',
    promosSubtitle: 'व्हाट्सएप ऑफर और प्रिंट होने वाले काउंटर पोस्टर बनाएं — अपना बंडल भी जोड़ें।',
    analyticsTitle: 'बिज़नेस और इन्वेंटरी एनालिटिक्स',
    analyticsSubtitle: 'सभी आंकड़े और चार्ट आपके लाइव स्टॉक रजिस्टर से सीधे गणना किए गए हैं।',
    settingsTitle: 'दुकान प्रोफ़ाइल और सेवाएं',
    settingsSubtitle: 'अपनी दुकान की जानकारी, GSTIN/PAN सत्यापन और बैकअप प्रबंधित करें।',
    tagline: 'SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!',
    addProduct: 'नया प्रोडक्ट जोड़ें',
    runAnalysis: 'स्टॉक विश्लेषण चलाएं',
    analyzing: 'विश्लेषण जारी...',
    generatePromo: 'प्रमोशन और पोस्टर बनाएं',
    kpiTotalProducts: 'कुल प्रोडक्ट',
    kpiStockValuation: 'कुल स्टॉक मूल्य',
    kpiExpiringOverstock: 'एक्सपायरिंग / अतिरिक्त स्टॉक',
    kpiRestockAlerts: 'रीस्टॉक अलर्ट',
    clearanceOpportunities: 'तुरंत क्लीयरेंस अवसर',
    restockRecommendations: 'रीस्टॉक सुझाव',
    categoryValuation: 'श्रेणी के अनुसार मूल्य',
    stockHealth: 'स्टॉक स्वास्थ्य वितरण',
    recentActivities: 'दुकान की हालिया गतिविधियाँ',
    storeHealthScore: 'स्टॉक स्वास्थ्य स्कोर',
    quickActions: 'काउंटर शॉर्टकट',
    smartBundlesTitle: 'तैयार स्मार्ट बंडल',
    viewAll: 'सभी देखें',
    details: 'विवरण',
    bulkPaste: 'बल्क पेस्ट',
    csvImport: 'CSV इम्पोर्ट',
    csvExport: 'CSV एक्सपोर्ट',
    googleSheets: 'Google शीट्स',
    searchPlaceholder: 'प्रोडक्ट या श्रेणी खोजें...',
    allCategories: 'सभी श्रेणियाँ',
    allStatuses: 'सभी स्थिति',
    colProduct: 'प्रोडक्ट',
    colCategory: 'श्रेणी',
    colQty: 'मात्रा (न्यूनतम)',
    colPrice: 'कीमत',
    colDate: 'तारीख',
    colStatus: 'स्थिति',
    colActions: 'कार्रवाई',
    statusHealthy: 'स्वस्थ स्टॉक',
    statusNearExpiry: 'जल्द एक्सपायरी',
    statusExpired: 'एक्सपायर',
    statusLowStock: 'कम स्टॉक',
    statusOverstocked: 'अतिरिक्त स्टॉक',
    triageClearance: '1. तुरंत क्लीयरेंस',
    triageRestock: '2. रीस्टॉक अलर्ट',
    triageBundling: '3. स्मार्ट बंडलिंग कॉम्बो',
    scanBill: 'बिल / पैक स्कैन करें',
    alertCenterTitle: 'अलर्ट और सूचना केंद्र',
    noActiveAlerts: 'कोई सक्रिय अलर्ट नहीं है।',
    takeActionArrow: 'कार्रवाई करें →',
    markRead: 'पढ़ा हुआ चिह्नित करें',
    accountGoogle: 'Google खाता',
    accountLocal: 'व्यापारी खाता',
    accountDemo: 'डेमो मोड',
    signOut: 'लॉग आउट',
    askVyapaarAi: 'व्यापार AI से पूछें',
    aiAdvisorTitle: 'SmartVyapaar AI सलाहकार',
    liveStoreContext: 'लाइव दुकान डेटा',
    panVerified: 'PAN सत्यापित',
    totalUnitsOnShelf: 'कुल यूनिट शेल्फ पर',
    recoveryPotential: 'वसूली क्षमता:',
    expiringLabel: 'जल्द एक्सपायरी',
    overstockedLabel: 'अतिरिक्त स्टॉक',
    skusBelowThreshold: 'प्रोडक्ट न्यूनतम सीमा से कम',
    playbookTitle: 'SmartVyapaar दैनिक एक्शन प्लेबुक',
    geminiAiActive: 'Gemini AI सक्रिय',
    engineActive: 'SmartVyapaar इंजन सक्रिय',
    step1Clearance: 'चरण 1 • क्लीयरेंस',
    step2Reorder: 'चरण 2 • रीऑर्डर',
    step3Bundles: 'चरण 3 • स्मार्ट बंडल',
    promotePrefix: 'प्रमोट करें:',
    expiringItemsFallback: 'एक्सपायरिंग आइटम',
    supplierOrdersQueued: 'सप्लायर ऑर्डर तैयार',
    readyComboOffers: 'स्मार्ट कॉम्बो ऑफर तैयार',
    healthySkusLabel: 'स्वस्थ आइटम',
    needActionLabel: 'ध्यान आवश्यक',
    healthGood: 'अच्छा',
    healthAct: 'कार्रवाई',
    noUrgentClearance: 'अभी कोई तत्काल क्लीयरेंस आइटम नहीं है।',
    promoOffShort: 'ऑफर',
    actionLabel: 'कार्रवाई',
    aboveMinThresholds: 'सभी प्रोडक्ट न्यूनतम सीमा से ऊपर हैं।',
    leftSuffix: 'शेष',
    unitsLabel: 'यूनिट',
    estPrefix: 'अनुमान:',
    buildOwnBundle: 'अपना बंडल बनाएं →',
    offerPrefix: 'ऑफर',
    offSuffix: 'छूट',
    noRecentActivities: 'कोई हालिया गतिविधि दर्ज नहीं है।',
    exactMathTitle: 'सटीक गणित की गारंटी:',
    exactMathDesc: 'एक्सपायरी दिन, न्यूनतम सीमा, छूट और रीऑर्डर मात्रा की गणना सटीक नियमों से होती है। Gemini सलाह और बंडल जोड़ियाँ बेहतर बनाता है।',
    geminiConnected: 'Gemini AI कनेक्टेड',
    clearanceSectionDesc: 'जल्द एक्सपायर होने वाले, एक्सपायर्ड और अतिरिक्त स्टॉक वाले आइटम जिन्हें तुरंत निकालने की ज़रूरत है।',
    restockSectionDesc: 'न्यूनतम सुरक्षित सीमा से कम स्टॉक वाले आइटम जिन्हें सप्लायर से मंगाना ज़रूरी है।',
    bundlingSectionDesc: 'धीमे/अतिरिक्त स्टॉक को तेज़ बिकने वाले प्रोडक्ट्स के साथ मिलाकर ज़्यादा बिक्री वाले कॉम्बो।',
    noClearanceMsg: 'अभी किसी आइटम पर तत्काल क्लीयरेंस की आवश्यकता नहीं है।',
    noRestockMsg: 'सभी प्रोडक्ट न्यूनतम सुरक्षित सीमा से ऊपर हैं।',
    noBundlingMsg: 'स्मार्ट कॉम्बो सुझाव पाने के लिए कम से कम 2 प्रोडक्ट जोड़ें।',
    recommendedActionLabel: 'सुझावित कार्रवाई',
    aiInsightSource: 'AI सलाह',
    ruleEngineSource: 'नियम इंजन',
    suggestOffPrefix: 'सुझाव',
    estRecoveryLabel: 'अनुमानित वसूली:',
    quarantineDoNotSell: 'अलग रखें / न बेचें',
    launchClearancePromo: 'क्लीयरेंस ऑफर बनाएं',
    currentCol: 'मौजूदा',
    minSafeCol: 'न्यूनतम',
    reorderCol: 'रीऑर्डर',
    estReorderBudget: 'अनुमानित रीऑर्डर बजट:',
    aiComboBadge: 'AI कॉम्बो',
    promoteThisBundle: 'इस बंडल को प्रमोट करें',
    sortByDate: 'एक्सपायरी / तारीख से क्रमबद्ध करें',
    sortByName: 'नाम से क्रमबद्ध करें (A–Z)',
    sortByQty: 'मात्रा से क्रमबद्ध करें (कम–ज़्यादा)',
    sortByPrice: 'कीमत से क्रमबद्ध करें (ज़्यादा–कम)',
    showingLabel: 'दिखा रहे हैं:',
    itemsWord: 'आइटम',
    filteredStockValue: 'चयनित स्टॉक मूल्य:',
    exportingLabel: 'एक्सपोर्ट हो रहा है...',
    emptyInventoryMsg: 'चुने गए फ़िल्टर से कोई प्रोडक्ट नहीं मिला।',
    minPrefix: 'न्यूनतम:',
    totalInventoryValue: 'कुल इन्वेंटरी मूल्य',
    totalUnitsTitle: 'कुल यूनिट्स',
    clearanceRecoveryEst: 'क्लीयरेंस वसूली अनुमान',
    activeCategoriesLabel: 'सक्रिय श्रेणियाँ',
    categoryValuationChartTitle: 'श्रेणी के अनुसार इन्वेंटरी मूल्य',
    expiryHorizonTitle: 'एक्सपायरी समय वितरण',
    stockLevelDistTitle: 'स्टॉक स्तर वितरण',
    categoryBreakdownTitle: 'श्रेणीवार तालिका',
    colSkus: 'आइटम',
    colUnits: 'यूनिट्स',
    colValuation: 'मूल्य',
    dataIntegrityTitle: 'डेटा सटीकता नोट:',
    dataIntegrityDesc: 'ऊपर दिखाए गए सभी रुपये मूल्य और स्टॉक स्वास्थ्य आंकड़े सीधे आपकी लाइव इन्वेंटरी से गणना किए गए हैं।',
    noCategoryData: 'अभी कोई श्रेणी डेटा उपलब्ध नहीं है।',
    addProductsHealth: 'स्टॉक स्वास्थ्य देखने के लिए प्रोडक्ट जोड़ें।',
    choosePromoteTitle: '1. चुनें कि क्या प्रमोट करना है',
    singleItemTab: 'सिंगल आइटम',
    storeBundlesTab: 'दुकान बंडल',
    ownBundleTab: 'अपना बंडल',
    selectProductLabel: 'प्रोडक्ट चुनें',
    selectBundleLabel: 'सुझावित या सेव किया गया बंडल चुनें',
    promoTypeLabel: 'प्रमोशन प्रकार',
    promoTypeClearance: 'तुरंत क्लीयरेंस',
    promoTypeBundle: 'बंडल डील',
    promoTypeRestock: 'नया स्टॉक आया',
    promoTypeFestival: 'त्योहार ऑफर',
    marketingToneLabel: 'प्रचार शैली (Tone)',
    discountPercentLabel: 'छूट प्रतिशत (Discount)',
    languageFieldLabel: 'भाषा चुनें',
    includeMapsLabel: 'WhatsApp ऑफर में Google Maps "दुकान लोकेशन" लिंक शामिल करें',
    generatingPromo: 'कैंपेन और पोस्टर तैयार हो रहा है...',
    regeneratePromo: 'दोबारा प्रमोशन और पोस्टर बनाएं',
    promoEmptyTitle: 'प्रमोशन और काउंटर पोस्टर बनाने के लिए तैयार',
    promoEmptyDesc: 'कोई प्रोडक्ट, सेव बंडल चुनें या "अपना बंडल" पर क्लिक करें और अपनी दुकान के Google Maps लिंक व प्रिंट-रेडी पोस्टर के साथ ऑफर तैयार करें।',
    storeDetailsTitle: 'दुकान का विवरण',
    taxIdVerifiedBadge: 'टैक्स आईडी सत्यापित',
    bizNameLabel: 'दुकान / व्यवसाय का नाम *',
    storeCatLabel: 'दुकान की श्रेणी *',
    ownerNameLabel: 'मालिक का नाम *',
    shopLocationLabel: 'दुकान का पता (क्षेत्र / शहर) *',
    phoneLabel: 'WhatsApp / संपर्क नंबर',
    prefLangLabel: 'पसंदीदा प्रमोशन भाषा',
    storeCurrencyLabel: 'दुकान की मुद्रा',
    gstinPanCheckTitle: 'GSTIN / PAN व्यवसाय सत्यापन',
    panCardBtn: 'PAN कार्ड',
    checkValidityBtn: 'वैधता जांचें',
    checkingBtn: 'जांच जारी...',
    viewShopMaps: 'Google Maps पर दुकान देखें',
    saveStoreProfile: 'दुकान प्रोफ़ाइल सेव करें',
    savingBtn: 'सेव हो रहा है...',
    merchantAccountTitle: 'व्यापारी खाता',
    verifiedStoreBadge: 'सत्यापित दुकान',
    demoPreviewBadge: 'डेमो प्रीव्यू',
    demoPreviewDesc: 'आप अभी सैंपल किराना डेमो देख रहे हैं। निजी डेटा सेव रखने के लिए अपनी दुकान रजिस्टर करें या लॉगिन करें।',
    createStoreAccount: 'दुकान खाता बनाएं',
    signInBtn: 'लॉगिन करें',
    sheetsBackupTitle: 'Google शीट्स बैकअप',
    connectedBadge: 'कनेक्टेड',
    optionalBadge: 'वैकल्पिक',
    sheetsBackupDesc: 'अपना दैनिक स्टॉक रजिस्टर, मूल्य और एक्सपायरी अलर्ट सीधे Google Sheet में एक्सपोर्ट करें।',
    csvExportSettingsHint: 'Excel और Sheets डाउनलोड के लिए कभी भी इन्वेंटरी टैब में "CSV एक्सपोर्ट" उपयोग करें।',
    assistantCardTitle: 'SmartVyapaar सहायक',
    activeBadge: 'सक्रिय',
    assistantCardDesc: 'स्वचालित एक्सपायरी अलर्ट, कम स्टॉक रीऑर्डर गणना, कस्टम बंडल और English / हिन्दी / मराठी प्रमोशन आपकी दुकान के लिए सक्रिय हैं।',
    counterSaleBtn: 'काउंटर बिक्री / रीस्टॉक',
    counterModalTitle: 'तुरंत काउंटर बिक्री और रीस्टॉक',
    counterModalSubtitle: 'दुकान में बिक्री या नया माल आने के बाद 1 क्लिक में स्टॉक अपडेट करें।',
    sellActionTab: 'बिक्री दर्ज करें (−)',
    restockActionTab: 'नया स्टॉक जोड़ें (+)',
    selectItemField: 'प्रोडक्ट चुनें',
    qtyChangeLabel: 'बिकी / जोड़ी गई मात्रा',
    currentShelfLabel: 'अभी उपलब्ध:',
    afterUpdateLabel: 'अपडेट के बाद:',
    lowStockWarningPreview: 'कम स्टॉक (Low Stock) अलर्ट तुरंत चालू हो जाएगा!',
    recordSaleConfirm: 'बिक्री दर्ज करें और स्टॉक घटाएं',
    addRestockConfirm: 'नया स्टॉक जोड़ें',
    cancelBtn: 'रद्द करें',
    quickSellTooltip: 'तुरंत बिक्री घटाएं',
    quickRestockTooltip: 'तुरंत स्टॉक जोड़ें',
  },
  mr: {
    navDashboard: 'डॅशबोर्ड',
    navInventory: 'इन्व्हेंटरी रजिस्टर',
    navIntelligence: 'AI स्टॉक तपासणी',
    navPromos: 'प्रमोशन स्टुडिओ',
    navAnalytics: 'बिझनेस अ‍ॅनालिटिक्स',
    navSettings: 'दुकान आणि सेवा',
    activeStore: 'सक्रिय दुकान',
    demoNotice: 'डेमो सँडबॉक्स सुरू — नमुना दुकान डेटा.',
    resetDemo: 'डेमो रीसेट करा',
    signInRegister: 'लॉगिन / नोंदणी',
    dashboardTitle: 'स्मार्ट बिझनेस डॅशबोर्ड',
    inventoryTitle: 'इन्व्हेंटरी रजिस्टर',
    inventorySubtitle: 'दैनिक माल जोडा, एक्सपायरी व दर तपासा आणि CSV/शीट्समध्ये एक्सपोर्ट करा.',
    intelligenceTitle: 'AI स्टॉक ट्रायएज आणि बंडलिंग',
    intelligenceSubtitle: 'एक्सपायरी क्लिअरन्स, रीस्टॉक अलर्ट आणि स्मार्ट कॉम्बो ऑफर्स.',
    promosTitle: 'हायपरलोकल प्रमोशन आणि पोस्टर स्टुडिओ',
    promosSubtitle: 'WhatsApp जाहिराती आणि प्रिंट करण्यायोग्य काउंटर पोस्टर तयार करा.',
    analyticsTitle: 'बिझनेस आणि इन्व्हेंटरी अ‍ॅनालिटिक्स',
    analyticsSubtitle: 'खालील सर्व आकडेवारी तुमच्या थेट इन्व्हेंटरीतून मोजली गेली आहे.',
    settingsTitle: 'दुकान प्रोफाइल आणि सेवा',
    settingsSubtitle: 'दुकानाची माहिती, GSTIN/PAN पडताळणी आणि बॅकअप व्यवस्थापित करा.',
    tagline: 'SmartVyapaar – Apna Vyapaar, Ab Aur Bhi Smart!',
    addProduct: 'नवीन उत्पादन जोडा',
    runAnalysis: 'स्टॉक तपासणी करा',
    analyzing: 'तपासणी सुरू...',
    generatePromo: 'प्रमोशन आणि पोस्टर बनवा',
    kpiTotalProducts: 'एकूण उत्पादने',
    kpiStockValuation: 'एकूण स्टॉक मूल्य',
    kpiExpiringOverstock: 'एक्सपायरिंग / जास्त स्टॉक',
    kpiRestockAlerts: 'रीस्टॉक अलर्ट',
    clearanceOpportunities: 'तात्काळ क्लिअरन्स संधी',
    restockRecommendations: 'रीस्टॉक शिफारसी',
    categoryValuation: 'वर्गवारीनुसार मूल्य',
    stockHealth: 'स्टॉक आरोग्य स्थिती',
    recentActivities: 'अलिकडील दुकान नोंदी',
    storeHealthScore: 'स्टॉक आरोग्य स्कोअर',
    quickActions: 'काउंटर शॉर्टकट',
    smartBundlesTitle: 'तयार स्मार्ट बंडल्स',
    viewAll: 'सर्व पहा',
    details: 'तपशील',
    bulkPaste: 'बल्क पेस्ट',
    csvImport: 'CSV इम्पोर्ट',
    csvExport: 'CSV एक्सपोर्ट',
    googleSheets: 'Google शीट्स',
    searchPlaceholder: 'उत्पादन किंवा वर्ग शोधा...',
    allCategories: 'सर्व वर्ग',
    allStatuses: 'सर्व स्थिती',
    colProduct: 'उत्पादन',
    colCategory: 'वर्ग',
    colQty: 'संख्या (किमान)',
    colPrice: 'दर',
    colDate: 'दिनांक',
    colStatus: 'स्थिती',
    colActions: 'कृती',
    statusHealthy: 'योग्य स्टॉक',
    statusNearExpiry: 'लवकर एक्सपायरी',
    statusExpired: 'एक्सपायर',
    statusLowStock: 'कमी स्टॉक',
    statusOverstocked: 'जास्त स्टॉक',
    triageClearance: '1. तात्काळ क्लिअरन्स',
    triageRestock: '2. रीस्टॉक अलर्ट',
    triageBundling: '3. स्मार्ट बंडलिंग कॉम्बो',
    scanBill: 'बिल / लेबल स्कॅन करा',
    alertCenterTitle: 'अलर्ट आणि सूचना केंद्र',
    noActiveAlerts: 'सध्या कोणतेही सक्रिय अलर्ट नाहीत.',
    takeActionArrow: 'कृती करा →',
    markRead: 'वाचलेले चिन्हांकित करा',
    accountGoogle: 'Google खाते',
    accountLocal: 'व्यापारी खाते',
    accountDemo: 'डेमो मोड',
    signOut: 'लॉग आउट',
    askVyapaarAi: 'व्यापार AI ला विचारा',
    aiAdvisorTitle: 'SmartVyapaar AI सल्लागार',
    liveStoreContext: 'थेट दुकान डेटा',
    panVerified: 'PAN पडताळलेले',
    totalUnitsOnShelf: 'एकूण नग शेल्फवर',
    recoveryPotential: 'वसुली क्षमता:',
    expiringLabel: 'एक्सपायरिंग',
    overstockedLabel: 'जास्त स्टॉक',
    skusBelowThreshold: 'उत्पादने किमान मर्यादेखाली',
    playbookTitle: 'SmartVyapaar दैनिक कृती प्लेबुक',
    geminiAiActive: 'Gemini AI सक्रिय',
    engineActive: 'SmartVyapaar इंजिन सक्रिय',
    step1Clearance: 'पायरी 1 • क्लिअरन्स',
    step2Reorder: 'पायरी 2 • रीऑर्डर',
    step3Bundles: 'पायरी 3 • बंडल्स',
    promotePrefix: 'प्रमोट करा:',
    expiringItemsFallback: 'एक्सपायरिंग वस्तू',
    supplierOrdersQueued: 'पुरवठादार ऑर्डर्स तयार',
    readyComboOffers: 'स्मार्ट कॉम्बो ऑफर्स तयार',
    healthySkusLabel: 'योग्य उत्पादने',
    needActionLabel: 'कृती आवश्यक',
    healthGood: 'छान',
    healthAct: 'कृती',
    noUrgentClearance: 'सध्या तात्काळ क्लिअरन्सची गरज नाही.',
    promoOffShort: 'ऑफर',
    actionLabel: 'कृती',
    aboveMinThresholds: 'सर्व उत्पादने किमान मर्यादेपेक्षा जास्त आहेत.',
    leftSuffix: 'शिल्लक',
    unitsLabel: 'नग',
    estPrefix: 'अंदाजे:',
    buildOwnBundle: 'स्वतःचा बंडल बनवा →',
    offerPrefix: 'ऑफर',
    offSuffix: 'सवलत',
    noRecentActivities: 'अलीकडील नोंदी उपलब्ध नाहीत.',
    exactMathTitle: 'अचूक गणिताची हमी:',
    exactMathDesc: 'एक्सपायरी दिवस, किमान मर्यादा, सवलत आणि रीऑर्डर संख्या अचूक नियमांनी मोजली जाते. Gemini सल्ला आणि बंडल जोड्या सुचवते.',
    geminiConnected: 'Gemini AI जोडलेले',
    clearanceSectionDesc: 'लवकर एक्सपायर होणारे, एक्सपायर झालेले आणि जादा स्टॉक असलेले आयटम.',
    restockSectionDesc: 'किमान सुरक्षित मर्यादेपेक्षा कमी स्टॉक असलेली उत्पादने.',
    bundlingSectionDesc: 'जादा स्टॉक वेगाने विकल्या जाणाऱ्या वस्तूंसोबत जोडून जास्त विक्री करणारे कॉम्बो.',
    noClearanceMsg: 'सध्या कोणत्याही वस्तूवर तातडीच्या क्लिअरन्सची गरज नाही.',
    noRestockMsg: 'सर्व उत्पादने किमान सुरक्षित मर्यादेवर आहेत.',
    noBundlingMsg: 'स्मार्ट कॉम्बोसाठी किमान 2 उत्पादने जोडा.',
    recommendedActionLabel: 'सुचवलेली कृती',
    aiInsightSource: 'AI सल्ला',
    ruleEngineSource: 'नियम इंजिन',
    suggestOffPrefix: 'शिफारस',
    estRecoveryLabel: 'अंदाजे वसुली:',
    quarantineDoNotSell: 'वेगळे ठेवा / विकू नका',
    launchClearancePromo: 'क्लिअरन्स ऑफर बनवा',
    currentCol: 'सध्याचा',
    minSafeCol: 'किमान',
    reorderCol: 'रीऑर्डर',
    estReorderBudget: 'अंदाजे रीऑर्डर बजेट:',
    aiComboBadge: 'AI कॉम्बो',
    promoteThisBundle: 'हा बंडल प्रमोट करा',
    sortByDate: 'एक्सपायरी / तारखेनुसार क्रमवारी',
    sortByName: 'नावानुसार क्रमवारी (A–Z)',
    sortByQty: 'संख्येनुसार क्रमवारी (कमी–जास्त)',
    sortByPrice: 'किमतीनुसार क्रमवारी (जास्त–कमी)',
    showingLabel: 'दाखवत आहोत:',
    itemsWord: 'उत्पादने',
    filteredStockValue: 'निवडलेल्या स्टॉकचे मूल्य:',
    exportingLabel: 'एक्सपोर्ट होत आहे...',
    emptyInventoryMsg: 'निवडलेल्या फिल्टरनुसार कोणतेही उत्पादन सापडले नाही.',
    minPrefix: 'किमान:',
    totalInventoryValue: 'एकूण इन्व्हेंटरी मूल्य',
    totalUnitsTitle: 'एकूण नग',
    clearanceRecoveryEst: 'अंदाजे क्लिअरन्स वसुली',
    activeCategoriesLabel: 'सक्रिय वर्ग',
    categoryValuationChartTitle: 'वर्गवारीनुसार इन्व्हेंटरी मूल्य',
    expiryHorizonTitle: 'एक्सपायरी कालावधी वितरण',
    stockLevelDistTitle: 'स्टॉक पातळी वितरण',
    categoryBreakdownTitle: 'वर्गवार तक्ता',
    colSkus: 'उत्पादने',
    colUnits: 'नग',
    colValuation: 'मूल्य',
    dataIntegrityTitle: 'डेटा अचूकता नोंद:',
    dataIntegrityDesc: 'वरील सर्व रुपये मूल्य आणि स्टॉक स्थिती थेट तुमच्या सध्याच्या इन्व्हेंटरीतून मोजलेली आहे.',
    noCategoryData: 'अद्याप वर्गवारी डेटा उपलब्ध नाही.',
    addProductsHealth: 'स्टॉक स्थिती पाहण्यासाठी उत्पादने जोडा.',
    choosePromoteTitle: '1. काय प्रमोट करायचे ते निवडा',
    singleItemTab: 'एक उत्पादन',
    storeBundlesTab: 'दुकान बंडल्स',
    ownBundleTab: 'स्वतःचा बंडल',
    selectProductLabel: 'उत्पादन निवडा',
    selectBundleLabel: 'सुचवलेला किंवा जतन केलेला बंडल निवडा',
    promoTypeLabel: 'प्रमोशन प्रकार',
    promoTypeClearance: 'तात्काळ क्लिअरन्स',
    promoTypeBundle: 'बंडल डील',
    promoTypeRestock: 'नवीन माल आला',
    promoTypeFestival: 'सण विशेष ऑफर',
    marketingToneLabel: 'प्रचार शैली (Tone)',
    discountPercentLabel: 'सवलत टक्केवारी',
    languageFieldLabel: 'भाषा निवडा',
    includeMapsLabel: 'WhatsApp ऑफरमध्ये Google Maps "दुकान पत्ता" लिंक जोडा',
    generatingPromo: 'जाहिरात आणि पोस्टर तयार होत आहे...',
    regeneratePromo: 'पुन्हा प्रमोशन आणि पोस्टर बनवा',
    promoEmptyTitle: 'प्रमोशन आणि काउंटर पोस्टर बनवण्यासाठी तयार',
    promoEmptyDesc: 'एक उत्पादन, बंडल निवडा किंवा "स्वतःचा बंडल" क्लिक करून दुकानाच्या Google Maps लिंकसह जाहिरात आणि प्रिंट पोस्टर तयार करा.',
    storeDetailsTitle: 'दुकानाचा तपशील',
    taxIdVerifiedBadge: 'टॅक्स आयडी पडताळलेले',
    bizNameLabel: 'दुकान / व्यवसायाचे नाव *',
    storeCatLabel: 'दुकानाचा प्रकार *',
    ownerNameLabel: 'मालकाचे नाव *',
    shopLocationLabel: 'दुकानाचा पत्ता (परिसर / शहर) *',
    phoneLabel: 'WhatsApp / संपर्क क्रमांक',
    prefLangLabel: 'पसंतीची प्रमोशन भाषा',
    storeCurrencyLabel: 'दुकानाचे चलन',
    gstinPanCheckTitle: 'GSTIN / PAN व्यवसाय पडताळणी',
    panCardBtn: 'PAN कार्ड',
    checkValidityBtn: 'वैधता तपासा',
    checkingBtn: 'तपासत आहोत...',
    viewShopMaps: 'Google Maps वर दुकान पहा',
    saveStoreProfile: 'दुकान प्रोफाइल जतन करा',
    savingBtn: 'जतन होत आहे...',
    merchantAccountTitle: 'व्यापारी खाते',
    verifiedStoreBadge: 'पडताळलेले दुकान',
    demoPreviewBadge: 'डेमो प्रीव्यू',
    demoPreviewDesc: 'तुम्ही सध्या नमुना किराणा डेमो पाहत आहात. खाजगी नोंदी जतन ठेवण्यासाठी नोंदणी किंवा लॉगिन करा.',
    createStoreAccount: 'दुकान खाते बनवा',
    signInBtn: 'लॉगिन करा',
    sheetsBackupTitle: 'Google शीट्स बॅकअप',
    connectedBadge: 'जोडलेले',
    optionalBadge: 'ऐच्छिक',
    sheetsBackupDesc: 'दैनिक स्टॉक रजिस्टर, मूल्य आणि एक्सपायरी अलर्ट थेट Google Sheet वर एक्सपोर्ट करा.',
    csvExportSettingsHint: 'Excel आणि Sheets डाउनलोडसाठी कधीही इन्व्हेंटरी टॅबमधील "CSV एक्सपोर्ट" वापरा.',
    assistantCardTitle: 'SmartVyapaar सहाय्यक',
    activeBadge: 'सक्रिय',
    assistantCardDesc: 'स्वयंचलित एक्सपायरी अलर्ट, कमी स्टॉक रीऑर्डर गणना, कस्टम बंडल आणि English / हिन्दी / मराठी जाहिराती तुमच्या दुकानासाठी सुरू आहेत.',
    counterSaleBtn: 'काउंटर विक्री / रीस्टॉक',
    counterModalTitle: 'तातडीची काउंटर विक्री आणि रीस्टॉक',
    counterModalSubtitle: 'दुकानातील विक्री किंवा नवीन माल आल्यावर 1 क्लिकमध्ये स्टॉक अपडेट करा.',
    sellActionTab: 'विक्री नोंदवा (−)',
    restockActionTab: 'नवीन माल जोडा (+)',
    selectItemField: 'उत्पादन निवडा',
    qtyChangeLabel: 'विकलेले / जोडलेले नग',
    currentShelfLabel: 'सध्याचा स्टॉक:',
    afterUpdateLabel: 'अपडेटनंतर:',
    lowStockWarningPreview: 'कमी स्टॉक (Low Stock) अलर्ट लगेच सुरू होईल!',
    recordSaleConfirm: 'विक्री नोंदवा आणि स्टॉक कमी करा',
    addRestockConfirm: 'नवीन स्टॉक जोडा',
    cancelBtn: 'रद्द करा',
    quickSellTooltip: 'तातडीची विक्री वजा करा',
    quickRestockTooltip: 'तातडीने स्टॉक जोडा',
  },
};
