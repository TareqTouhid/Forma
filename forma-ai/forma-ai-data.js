/* Forma AI — Saudi-market SAMPLE DATA. Every company, CR number, price and history below is FICTIONAL
   and generated for demonstration. Price benchmarks are plausible synthetic ranges, not market quotes. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FormaData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const categories = ['IT & electronics', 'Industrial supplies', 'Office & furniture', 'Logistics', 'Professional services'];
  const cities = {
    Riyadh: { ar: 'الرياض', region: 'Central' }, Jeddah: { ar: 'جدة', region: 'West' }, Dammam: { ar: 'الدمام', region: 'East' },
    Khobar: { ar: 'الخبر', region: 'East' }, Makkah: { ar: 'مكة المكرمة', region: 'West' }, Madinah: { ar: 'المدينة المنورة', region: 'West' },
    Jubail: { ar: 'الجبيل', region: 'East' }, Yanbu: { ar: 'ينبع', region: 'West' }, Tabuk: { ar: 'تبوك', region: 'North' },
    Abha: { ar: 'أبها', region: 'South' }, Qassim: { ar: 'القصيم', region: 'Central' }, Hail: { ar: 'حائل', region: 'North' }
  };
  // Category keywords drive item->category inference (English + Arabic).
  const categoryKeywords = {
    'IT & electronics': ['laptop', 'monitor', 'keyboard', 'mouse', 'server', 'switch', 'router', 'printer', 'toner', 'tablet', 'phone', 'ups', 'cable', 'camera', 'projector', 'ssd', 'access point', 'firewall', 'لابتوب', 'شاشة', 'لوحة مفاتيح', 'طابعة', 'خادم', 'راوتر', 'كاميرا', 'جهاز'],
    'Industrial supplies': ['valve', 'pump', 'bearing', 'helmet', 'gloves', 'boots', 'safety', 'ppe', 'pipe', 'fitting', 'generator', 'compressor', 'welding', 'forklift', 'cable tray', 'breaker', 'extinguisher', 'harness', 'خوذة', 'قفازات', 'مضخة', 'صمام', 'مولد', 'سلامة', 'أنابيب', 'طفاية'],
    'Office & furniture': ['chair', 'desk', 'table', 'cabinet', 'sofa', 'shelf', 'paper', 'a4', 'stationery', 'whiteboard', 'locker', 'partition', 'workstation', 'pantry', 'كرسي', 'مكتب', 'طاولة', 'خزانة', 'ورق', 'قرطاسية', 'كنب', 'رف'],
    'Logistics': ['freight', 'shipping', 'delivery', 'pallet', 'container', 'trucking', 'warehouse', 'courier', 'customs', 'cold chain', 'شحن', 'نقل', 'مستودع', 'حاوية', 'تخليص'],
    'Professional services': ['audit', 'consulting', 'training', 'legal', 'translation', 'maintenance contract', 'cleaning', 'security guard', 'catering', 'design', 'تدقيق', 'استشارات', 'تدريب', 'ترجمة', 'نظافة', 'ضيافة', 'صيانة']
  };
  // Synthetic per-unit price benchmarks in SAR (min / typical / max) used for anomaly checks.
  const benchmarks = {
    'laptop': { min: 3200, typ: 4300, max: 6500, unit: 'pcs' }, 'monitor': { min: 600, typ: 850, max: 1400, unit: 'pcs' },
    'keyboard': { min: 70, typ: 120, max: 260, unit: 'pcs' }, 'printer': { min: 700, typ: 1500, max: 4200, unit: 'pcs' },
    'switch': { min: 900, typ: 2200, max: 6800, unit: 'pcs' }, 'ups': { min: 500, typ: 1100, max: 3200, unit: 'pcs' },
    'chair': { min: 280, typ: 520, max: 1300, unit: 'pcs' }, 'desk': { min: 450, typ: 900, max: 2200, unit: 'pcs' },
    'a4 paper': { min: 12, typ: 16, max: 24, unit: 'ream' }, 'cabinet': { min: 500, typ: 1100, max: 2600, unit: 'pcs' },
    'helmet': { min: 14, typ: 26, max: 60, unit: 'pcs' }, 'gloves': { min: 4, typ: 9, max: 22, unit: 'pair' },
    'safety boots': { min: 90, typ: 165, max: 320, unit: 'pair' }, 'pump': { min: 1800, typ: 5200, max: 21000, unit: 'pcs' },
    'valve': { min: 120, typ: 480, max: 3800, unit: 'pcs' }, 'extinguisher': { min: 90, typ: 160, max: 320, unit: 'pcs' },
    'pallet freight riyadh-jeddah': { min: 180, typ: 260, max: 420, unit: 'pallet' }
  };
  // Fictional supplier directory. rating 0-5, onTime 0-1, certs list, capacity = relative monthly capacity index.
  const suppliers = [
    { id: 'S-001', name: 'Nexa Supply Co.', cr: '1010896432', city: 'Riyadh', cats: ['IT & electronics', 'Office & furniture'], rating: 4.5, onTime: 0.94, certs: ['ISO 9001'], nitaqat: 'Platinum', capacity: 8, years: 9, verified: true },
    { id: 'S-002', name: 'Atlas Technology', cr: '1010123456', city: 'Riyadh', cats: ['IT & electronics'], rating: 4.2, onTime: 0.91, certs: ['ISO 9001', 'ISO 27001'], nitaqat: 'High green', capacity: 7, years: 12, verified: true },
    { id: 'S-003', name: 'Meridian Systems', cr: '4030456931', city: 'Jeddah', cats: ['IT & electronics', 'Professional services'], rating: 4.0, onTime: 0.88, certs: ['ISO 9001'], nitaqat: 'Medium green', capacity: 6, years: 7, verified: true },
    { id: 'S-004', name: 'Cedar Industrial', cr: '2050104639', city: 'Dammam', cats: ['Industrial supplies'], rating: 4.4, onTime: 0.93, certs: ['ISO 9001', 'ISO 45001'], nitaqat: 'High green', capacity: 9, years: 15, verified: false },
    { id: 'S-005', name: 'Northstar Trading', cr: '1010963452', city: 'Riyadh', cats: ['Office & furniture', 'Industrial supplies'], rating: 3.6, onTime: 0.79, certs: [], nitaqat: 'Low green', capacity: 4, years: 3, verified: false },
    { id: 'S-006', name: 'Al-Rawabi Office Systems', cr: '1010552210', city: 'Riyadh', cats: ['Office & furniture'], rating: 4.6, onTime: 0.96, certs: ['ISO 9001', 'BIFMA'], nitaqat: 'Platinum', capacity: 8, years: 18, verified: true },
    { id: 'S-007', name: 'Najd Workplace Solutions', cr: '1131007741', city: 'Qassim', cats: ['Office & furniture'], rating: 4.1, onTime: 0.87, certs: ['ISO 9001'], nitaqat: 'Medium green', capacity: 5, years: 8, verified: true },
    { id: 'S-008', name: 'Gulf Pioneer Industrial', cr: '2050221187', city: 'Jubail', cats: ['Industrial supplies', 'Logistics'], rating: 4.7, onTime: 0.97, certs: ['ISO 9001', 'ISO 14001', 'ISO 45001'], nitaqat: 'Platinum', capacity: 10, years: 21, verified: true },
    { id: 'S-009', name: 'Red Sea Safety Supplies', cr: '4030871120', city: 'Jeddah', cats: ['Industrial supplies'], rating: 4.3, onTime: 0.9, certs: ['ISO 45001', 'SASO'], nitaqat: 'High green', capacity: 6, years: 11, verified: true },
    { id: 'S-010', name: 'Eastern Pumps & Valves', cr: '2050663301', city: 'Khobar', cats: ['Industrial supplies'], rating: 4.5, onTime: 0.92, certs: ['ISO 9001', 'API Q1'], nitaqat: 'High green', capacity: 7, years: 16, verified: true },
    { id: 'S-011', name: 'Hijaz Logistics', cr: '4030119985', city: 'Jeddah', cats: ['Logistics'], rating: 4.2, onTime: 0.89, certs: ['ISO 9001'], nitaqat: 'Medium green', capacity: 8, years: 10, verified: true },
    { id: 'S-012', name: 'Kingdom Freight Link', cr: '1010334458', city: 'Riyadh', cats: ['Logistics'], rating: 4.4, onTime: 0.94, certs: ['ISO 9001', 'GDP'], nitaqat: 'High green', capacity: 9, years: 13, verified: true },
    { id: 'S-013', name: 'Dammam Cold Chain', cr: '2050774412', city: 'Dammam', cats: ['Logistics'], rating: 3.9, onTime: 0.84, certs: ['HACCP'], nitaqat: 'Medium green', capacity: 4, years: 6, verified: true },
    { id: 'S-014', name: 'Tuwaiq Advisory', cr: '1010449021', city: 'Riyadh', cats: ['Professional services'], rating: 4.6, onTime: 0.95, certs: ['ISO 9001'], nitaqat: 'Platinum', capacity: 5, years: 9, verified: true },
    { id: 'S-015', name: 'Layali Training & Development', cr: '4030227709', city: 'Makkah', cats: ['Professional services'], rating: 4.0, onTime: 0.9, certs: [], nitaqat: 'Medium green', capacity: 3, years: 5, verified: true },
    { id: 'S-016', name: 'Sahara Facility Services', cr: '1010998312', city: 'Riyadh', cats: ['Professional services'], rating: 3.8, onTime: 0.83, certs: ['ISO 9001'], nitaqat: 'Low green', capacity: 7, years: 8, verified: true },
    { id: 'S-017', name: 'Asir Technical Supplies', cr: '5855102388', city: 'Abha', cats: ['IT & electronics', 'Industrial supplies'], rating: 3.7, onTime: 0.8, certs: [], nitaqat: 'Medium green', capacity: 3, years: 4, verified: true },
    { id: 'S-018', name: 'Madinah Business Equipment', cr: '4650441207', city: 'Madinah', cats: ['Office & furniture', 'IT & electronics'], rating: 4.1, onTime: 0.88, certs: ['ISO 9001'], nitaqat: 'High green', capacity: 5, years: 9, verified: true },
    { id: 'S-019', name: 'Yanbu Petrochem Supply', cr: '4700221199', city: 'Yanbu', cats: ['Industrial supplies'], rating: 4.5, onTime: 0.93, certs: ['ISO 9001', 'ISO 14001'], nitaqat: 'Platinum', capacity: 8, years: 14, verified: true },
    { id: 'S-020', name: 'Tabuk Northern Trading', cr: '3550118830', city: 'Tabuk', cats: ['Industrial supplies', 'Office & furniture'], rating: 3.5, onTime: 0.78, certs: [], nitaqat: 'Low green', capacity: 3, years: 3, verified: false },
    { id: 'S-021', name: 'Khobar Digital Hub', cr: '2051093346', city: 'Khobar', cats: ['IT & electronics'], rating: 4.3, onTime: 0.91, certs: ['ISO 27001'], nitaqat: 'High green', capacity: 6, years: 7, verified: true },
    { id: 'S-022', name: 'Hail Agri & Industrial', cr: '3350667021', city: 'Hail', cats: ['Industrial supplies'], rating: 3.9, onTime: 0.85, certs: [], nitaqat: 'Medium green', capacity: 4, years: 6, verified: true },
    { id: 'S-023', name: 'Jeddah Premier Furniture', cr: '4030990412', city: 'Jeddah', cats: ['Office & furniture'], rating: 4.4, onTime: 0.92, certs: ['ISO 9001', 'BIFMA'], nitaqat: 'High green', capacity: 7, years: 17, verified: true },
    { id: 'S-024', name: 'Riyadh Print & Paper', cr: '1010221944', city: 'Riyadh', cats: ['Office & furniture'], rating: 4.2, onTime: 0.95, certs: ['FSC'], nitaqat: 'Medium green', capacity: 6, years: 11, verified: true }
  ];
  // Sample RFQ documents (English, Arabic, mixed) for the extraction demo.
  const sampleDocs = [
    { id: 'DOC-EN-1', lang: 'en', title: 'Branch fit-out request (email)', text: 'Hi team,\nPlease quote for our new Jeddah branch, delivery needed by 15 March 2027, payment 30 days.\n1) 40 x Ergonomic office chair, mesh back\n2) 20 desks 160cm, walnut finish @ SAR 950 each\n3) 6 cartons x 12 units A4 paper 80gsm\n4) Filing cabinet 4-drawer - 8 pcs\nWarranty: 24 months on furniture.\nThanks, Procurement' },
    { id: 'DOC-EN-2', lang: 'en', title: 'IT refresh (table paste)', text: '100 monitors 27" at SAR 850 each\n50 keyboards, Arabic/English layout\n25 laptops 14", 16GB RAM; SAR 4,300 per unit\n10 network switches 24-port\nDeliver to Riyadh within 21 days. VAT 15% excluded.' },
    { id: 'DOC-AR-1', lang: 'ar', title: 'طلب معدات سلامة (عربي)', text: 'نحتاج إلى عرض سعر لموقع الجبيل الصناعي:\n١) ٢٠٠ خوذة سلامة\n٢) ٣٠٠ زوج قفازات بسعر ٩ ريال\n٣) ١٥٠ حذاء سلامة\nالتسليم خلال ٣٠ يوم، الدفع بعد ٦٠ يوم، الضمان ١٢ شهر.' },
    { id: 'DOC-MIX-1', lang: 'mixed', title: 'Mixed Arabic/English list', text: 'RFQ - الدمام\n٥٠ طابعة HP LaserJet\nCartons: 10 cartons x 20 units toner\nPump 3-phase 5kW - 4 pcs\nNo warranty or delivery date stated.' }
  ];
  // Synthetic 18 months of purchase history for analytics/recommendations (units SAR).
  const history = (function () {
    const rows = []; let seed = 20260101; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const plan = [
      ['IT & electronics', 'S-002', 118000, 'Riyadh'], ['IT & electronics', 'S-001', 64000, 'Riyadh'], ['Office & furniture', 'S-006', 52000, 'Riyadh'],
      ['Industrial supplies', 'S-008', 91000, 'Jubail'], ['Logistics', 'S-012', 27000, 'Riyadh'], ['Professional services', 'S-014', 38000, 'Riyadh'],
      ['Office & furniture', 'S-024', 9000, 'Riyadh'], ['Industrial supplies', 'S-009', 34000, 'Jeddah']
    ];
    for (let m = 0; m < 18; m++) {
      const d = new Date(Date.UTC(2025, 6 + m, 15)); const ym = d.toISOString().slice(0, 7);
      plan.forEach(([cat, sup, base, city]) => {
        if (rnd() < 0.18) return;
        const season = (ym.endsWith('-03') || ym.endsWith('-02')) ? 1.18 : 1; // pre-Ramadan stocking in this synthetic series
        const amount = Math.round(base * (0.7 + rnd() * 0.7) * season / 100) * 100;
        const listed = Math.round(amount * (1 + 0.04 + rnd() * 0.1));
        rows.push({ month: ym, category: cat, supplier: sup, city, amount, listed, onTime: rnd() < (suppliers.find(s => s.id === sup).onTime) });
      });
    }
    return rows;
  })();
  return { categories, cities, categoryKeywords, benchmarks, suppliers, sampleDocs, history, vat: 0.15, note: 'FICTIONAL SAMPLE DATA — not real companies, prices or transactions.' };
});
