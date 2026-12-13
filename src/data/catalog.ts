import type { Company, HQ, Manufacturer, Product, Role, User } from './types';

export const COMPANY: Company = {
  name: 'Demo Life Sciences Pvt Ltd',
  gstin: '09AAACD1234F1Z5',
  dl: 'UP32/20B/0001 · UP32/21B/0001',
  address: '4th Floor, Demo Tower, Vibhuti Khand, Gomti Nagar',
  city: 'Lucknow',
  state: 'Uttar Pradesh',
  phone: '+91 00000 00000',
  email: 'accounts@demolifesciences.example',
  invoicePrefix: 'BL',
  creditDays: 30,
  bank: 'Demo Bank · A/c 000000000000 · IFSC DEMO0000001',
  terms: 'Goods once sold will be taken back only as per company return policy. Subject to Lucknow jurisdiction.',
  launched: '2026-07-01',
};

export const MANUFACTURER: Manufacturer = {
  id: 'mf1',
  name: 'Zenova Formulations Pvt Ltd (fictional)',
  gstin: '02AABCZ9876K1Z3',
  address: 'Plot 00, Demo Industrial Area, Baddi, Himachal Pradesh',
  contact: 'Production planning desk',
  phone: '+91 00000 00001',
  terms: 'Third-party manufacturing · payment 30 days from GRN',
  leadDays: 7,
};

type P = [name: string, short: string, form: Product['form'], pack: string, category: string, gst: 5 | 12 | 18, pts: number, demand: number];
const RAW: P[] = [
  ['Cefora 200 Tab', 'CF', 'Tab', '10 tab strip', 'Antibiotic', 12, 182, 10],
  ['Pantozen 40 Tab', 'PN', 'Tab', '15 tab strip', 'Gastro', 12, 96, 8.5],
  ['Dextro-Plus Syrup 100 ml', 'DX', 'Syrup', '100 ml bottle', 'Cough & cold', 12, 74, 7.5],
  ['Calvita-D3 Cap', 'CV', 'Cap', '10 cap strip', 'Supplements', 12, 127, 6.5],
  ['Amoxiden 500 Cap', 'AM', 'Cap', '10 cap strip', 'Antibiotic', 12, 88, 4],
  ['Azivon 500 Tab', 'AZ', 'Tab', '3 tab strip', 'Antibiotic', 12, 64, 4.5],
  ['Rabizen-DSR Cap', 'RB', 'Cap', '10 cap strip', 'Gastro', 12, 112, 4.2],
  ['Ondafresh 4 Tab', 'OD', 'Tab', '10 tab strip', 'Gastro', 12, 46, 2.6],
  ['Montiva-LC Tab', 'MT', 'Tab', '10 tab strip', 'Respiratory', 12, 124, 3.8],
  ['Levoren-M Syrup 60 ml', 'LV', 'Syrup', '60 ml bottle', 'Respiratory', 12, 68, 2.8],
  ['Paracool 650 Tab', 'PC', 'Tab', '15 tab strip', 'Analgesic', 12, 24, 3.4],
  ['Aceflam-P Tab', 'AF', 'Tab', '10 tab strip', 'Analgesic', 12, 42, 2.6],
  ['Dolozen Gel 30 g', 'DG', 'Gel', '30 g tube', 'Analgesic', 18, 72, 1.8],
  ['Ferronova-XT Tab', 'FX', 'Tab', '10 tab strip', 'Supplements', 12, 118, 3.2],
  ['Zincobee Syrup 200 ml', 'ZB', 'Syrup', '200 ml bottle', 'Supplements', 12, 86, 2.2],
  ['Neurozen-OD Cap', 'NZ', 'Cap', '10 cap strip', 'Supplements', 12, 132, 2.4],
  ['Glimova-M2 Tab', 'GM', 'Tab', '15 tab strip', 'Diabetes', 12, 78, 2.6],
  ['Metorin-SR 500 Tab', 'MS', 'Tab', '15 tab strip', 'Diabetes', 12, 32, 2.2],
  ['Telmivar-40 Tab', 'TV', 'Tab', '15 tab strip', 'Cardiac', 12, 66, 2.4],
  ['Amlivia-5 Tab', 'AL', 'Tab', '15 tab strip', 'Cardiac', 12, 28, 1.6],
  ['Atorlin-10 Tab', 'AT', 'Tab', '10 tab strip', 'Cardiac', 12, 74, 1.8],
  ['Rosunova-10 Tab', 'RS', 'Tab', '10 tab strip', 'Cardiac', 12, 118, 1.6],
  ['Clopinex-75 Tab', 'CL', 'Tab', '10 tab strip', 'Cardiac', 12, 84, 1.3],
  ['Folinova Tab', 'FN', 'Tab', '10 tab strip', 'Gynae', 12, 58, 2.1],
  ['Progenta-SR 200 Tab', 'PG', 'Tab', '10 tab strip', 'Gynae', 12, 296, 1.5],
  ['Cranza-UT Sachet', 'CR', 'Sachet', '10 sachets', 'Gynae', 12, 142, 1.2],
  ['Lactozen Sachet', 'LZ', 'Sachet', '10 sachets', 'Gastro', 12, 38, 1.9],
  ['Cefora-O Dry Syrup 30 ml', 'CO', 'Syrup', '30 ml bottle', 'Paediatric', 12, 82, 2.6],
  ['Kidzical Drops 15 ml', 'KD', 'Drops', '15 ml bottle', 'Paediatric', 12, 54, 1.7],
  ['Paracool Drops 15 ml', 'PD', 'Drops', '15 ml bottle', 'Paediatric', 12, 32, 1.6],
  ['Dermazen-C Gel 20 g', 'DZ', 'Gel', '20 g tube', 'Derma', 18, 88, 1.4],
  ['Ketozen Cream 30 g', 'KZ', 'Gel', '30 g tube', 'Derma', 18, 96, 1.2],
  ['Itrasure 100 Cap', 'IT', 'Cap', '4 cap strip', 'Derma', 12, 168, 1.6],
  ['Ceforion 1 g Inj', 'CI', 'Inj', '1 vial', 'Antibiotic', 12, 58, 1.4],
  ['Pantozen IV Inj', 'PI', 'Inj', '1 vial', 'Gastro', 12, 46, 1.1],
  ['Ondafresh Inj 2 ml', 'OI', 'Inj', '2 ml ampoule', 'Gastro', 12, 14, 0.9],
  ['Orthoflex-D Tab', 'OF', 'Tab', '10 tab strip', 'Ortho', 12, 104, 1.6],
  ['Calvita-K2 Tab', 'CK', 'Tab', '10 tab strip', 'Ortho', 12, 162, 1.5],
  ['Coldivo Tab', 'CD', 'Tab', '10 tab strip', 'Cough & cold', 12, 34, 1.8],
  ['Hydrazen ORS Sachet', 'HZ', 'Sachet', '21 g sachet', 'Paediatric', 5, 18, 1.3],
];

const HSN: Record<Product['form'], string> = {
  Tab: '30049099', Cap: '30049099', Syrup: '30049011', Inj: '30042019', Drops: '30049039', Gel: '30049094', Sachet: '30045090',
};

export const PRODUCTS: Product[] = RAW.map(([name, short, form, pack, category, gst, pts], i) => {
  const ptr = name.startsWith('Calvita-D3') ? 148 : Math.round(pts * 1.165);
  return {
    id: `p${i + 1}`,
    name,
    short,
    form,
    pack,
    category,
    hsn: HSN[form],
    gst,
    pts,
    ptr,
    mrp: Math.round(ptr * 1.4),
    reorderLevel: Math.round(RAW[i]![7] * 60),
    active: true,
  };
});
export const DEMAND: number[] = RAW.map((r) => r[7]);

export const STOCKIST_SEED: { name: string; city: HQ; contact: string; onboarded: string; size: number; delay: number; slow?: boolean }[] = [
  { name: 'Shree Balaji Medical Agencies', city: 'Lucknow', contact: 'Owner desk', onboarded: '2026-07-01', size: 10, delay: 18 },
  { name: 'Awadh Medicos', city: 'Lucknow', contact: 'Purchase desk', onboarded: '2026-07-01', size: 7, delay: 24, slow: true },
  { name: 'Gomti Pharma Traders', city: 'Lucknow', contact: 'Purchase desk', onboarded: '2026-07-06', size: 6, delay: 20 },
  { name: 'Nawab Medical Hall', city: 'Lucknow', contact: 'Owner desk', onboarded: '2026-12-10', size: 4, delay: 20 },
  { name: 'Ganga Medical Distributors', city: 'Kanpur', contact: 'Accounts desk', onboarded: '2026-07-01', size: 8, delay: 21 },
  { name: 'Swastik Drug House', city: 'Kanpur', contact: 'Owner desk', onboarded: '2026-07-08', size: 5, delay: 26 },
  { name: 'Mangalam Medicals', city: 'Kanpur', contact: 'Purchase desk', onboarded: '2026-07-15', size: 4, delay: 30, slow: true },
  { name: 'Kashi Pharma Distributors', city: 'Varanasi', contact: 'Accounts desk', onboarded: '2026-07-01', size: 8, delay: 19 },
  { name: 'Sarnath Medical Agencies', city: 'Varanasi', contact: 'Owner desk', onboarded: '2026-07-10', size: 5, delay: 25 },
  { name: 'Sangam Medical Stores', city: 'Prayagraj', contact: 'Purchase desk', onboarded: '2026-07-01', size: 6, delay: 22, slow: true },
  { name: 'Triveni Pharma', city: 'Prayagraj', contact: 'Owner desk', onboarded: '2026-11-30', size: 4, delay: 20 },
  { name: 'Gorakh Medical Agency', city: 'Gorakhpur', contact: 'Owner desk', onboarded: '2026-07-01', size: 5, delay: 28, slow: true },
  { name: 'Rapti Pharma Distributors', city: 'Gorakhpur', contact: 'Accounts desk', onboarded: '2026-12-08', size: 4, delay: 20 },
];

export const MR_SEED: { name: string; hq: HQ; share: number; pct: number; status?: 'not-started' }[] = [
  { name: 'Rahul Mishra', hq: 'Lucknow', share: 1.25, pct: 0.78 },
  { name: 'Ankit Srivastava', hq: 'Lucknow', share: 0.95, pct: 0.66 },
  { name: 'Shweta Pandey', hq: 'Lucknow', share: 0.9, pct: 0.71 },
  { name: 'Rohit Verma', hq: 'Lucknow', share: 0.8, pct: 0.58 },
  { name: 'Pooja Singh', hq: 'Kanpur', share: 1.1, pct: 0.74 },
  { name: 'Vivek Dixit', hq: 'Kanpur', share: 0.9, pct: 0.61 },
  { name: 'Arjun Katiyar', hq: 'Kanpur', share: 0.8, pct: 0.55 },
  { name: 'Amit Yadav', hq: 'Varanasi', share: 1, pct: 0.52 },
  { name: 'Priya Jaiswal', hq: 'Varanasi', share: 0.95, pct: 0.63 },
  { name: 'Manish Rai', hq: 'Varanasi', share: 0.8, pct: 0.57 },
  { name: 'Neha Gupta', hq: 'Prayagraj', share: 1.1, pct: 0.69 },
  { name: 'Saurabh Tripathi', hq: 'Prayagraj', share: 0.9, pct: 0.6 },
  { name: 'Sanjay Tiwari', hq: 'Gorakhpur', share: 1, pct: 0.44, status: 'not-started' },
  { name: 'Deepak Chaurasia', hq: 'Gorakhpur', share: 0.9, pct: 0.5 },
  { name: 'Kiran Maurya', hq: 'Gorakhpur', share: 0.8, pct: 0.47, status: 'not-started' },
];

export const AREAS: Record<HQ, string[]> = {
  Lucknow: ['Gomti Nagar', 'Aliganj', 'Indira Nagar', 'Hazratganj', 'Charbagh', 'Mahanagar', 'Alambagh', 'Aminabad'],
  Kanpur: ['Swaroop Nagar', 'Kidwai Nagar', 'Civil Lines', 'Kakadeo', 'Govind Nagar', 'Arya Nagar'],
  Varanasi: ['Lanka', 'Sigra', 'Mahmoorganj', 'Bhelupur', 'Cantonment', 'Sarnath'],
  Prayagraj: ['Civil Lines', 'George Town', 'Katra', 'Tagore Town', 'Naini'],
  Gorakhpur: ['Golghar', 'Betiahata', 'Medical College Rd', 'Shahpur', 'Rapti Nagar'],
};

export const SPECIALITIES = ['Physician', 'Gynaecologist', 'Paediatrician', 'Orthopaedic', 'ENT', 'Dermatologist', 'Cardiologist', 'Diabetologist', 'General Practitioner', 'Chest Physician'];
export const DR_FIRST = ['Anil', 'Sunita', 'Rakesh', 'Meenakshi', 'Alok', 'Ritu', 'Vinod', 'Shalini', 'Ashok', 'Nandini', 'Pradeep', 'Sarita', 'Mukesh', 'Rekha', 'Sudhir', 'Archana', 'Naveen', 'Poonam', 'Arvind', 'Smita', 'Harish', 'Kalpana', 'Rajeev', 'Madhu', 'Sameer', 'Anupama', 'Yogesh', 'Bhavna', 'Gaurav', 'Seema', 'Imran', 'Nazia', 'Tarun', 'Divya', 'Hemant', 'Pallavi'];
export const DR_LAST = ['Agarwal', 'Srivastava', 'Tripathi', 'Saxena', 'Kapoor', 'Pathak', 'Chaturvedi', 'Bajpai', 'Dwivedi', 'Mehrotra', 'Rastogi', 'Awasthi', 'Nigam', 'Upadhyay', 'Kesarwani', 'Ansari', 'Siddiqui', 'Mathur', 'Bhatnagar', 'Sinha', 'Pande', 'Johri', 'Khanna', 'Malviya'];

/** Doctors named in the approved mockups (Rahul Mishra's Lucknow list). */
export const NAMED_DOCTORS = [
  { name: 'Dr. Anjali Mehta', speciality: 'Gynaecologist', area: 'Gomti Nagar' },
  { name: 'Dr. S. P. Shukla', speciality: 'Physician', area: 'Aliganj' },
  { name: 'Dr. Kavita Rao', speciality: 'ENT', area: 'Indira Nagar' },
  { name: 'Dr. Farah Khan', speciality: 'Paediatrician', area: 'Hazratganj' },
  { name: 'Dr. Manoj Verma', speciality: 'Orthopaedic', area: 'Charbagh' },
];

export const GIFTS = ['Prescription pads', 'Desk calendar 2027', 'Clinic diary', 'Pen set', 'Thermometer', 'BP monitor', 'Patient-education charts'];
export const BANKS = ['HDFC', 'SBI', 'ICICI', 'Axis', 'PNB', 'Bank of Baroda'];

export const STAFF = {
  admin: { name: 'Admin', initials: 'AD', role: 'Owner' },
  meera: { name: 'Meera S.', initials: 'MS', role: 'Accounts' },
  vikas: { name: 'Vikas T.', initials: 'VT', role: 'Manager' },
  ravi: { name: 'Ravi K.', initials: 'RK', role: 'Billing' },
  anita: { name: 'Anita J.', initials: 'AJ', role: 'Inventory' },
  auto: { name: 'RxFlow (auto)', initials: 'RX', role: 'System' },
};

export const USERS: User[] = [
  { id: 'u1', name: 'Admin', initials: 'AD', role: 'Owner / Admin', email: 'admin@demolifesciences.example', lastActive: '2026-12-13T19:28', status: 'Active' },
  { id: 'u2', name: 'Vikas Tandon', initials: 'VT', role: 'Sales Manager', email: 'vikas@demolifesciences.example', lastActive: '2026-12-13T21:02', status: 'Active' },
  { id: 'u3', name: 'Meera Sharma', initials: 'MS', role: 'Accounts', email: 'meera@demolifesciences.example', lastActive: '2026-12-13T22:15', status: 'Active' },
  { id: 'u4', name: 'Ravi Kumar', initials: 'RK', role: 'Billing', email: 'ravi@demolifesciences.example', lastActive: '2026-12-13T18:40', status: 'Active' },
  { id: 'u5', name: 'Anita Joshi', initials: 'AJ', role: 'Inventory', email: 'anita@demolifesciences.example', lastActive: '2026-12-12T17:05', status: 'Active' },
  { id: 'u6', name: 'Field MRs (15)', initials: 'MR', role: 'Medical Rep (CBO app)', email: 'CBO app sign-in by mobile OTP', lastActive: '2026-12-13T18:12', status: 'Active' },
];

export const PERM_AREAS = ['Command Center', 'Sales & Billing', 'Stockists', 'Inventory', 'Field Force', 'Doctors', 'Accounts', 'Reports', 'Insights', 'Audit', 'Settings'];
const all = (v: 'none' | 'view' | 'edit') => Object.fromEntries(PERM_AREAS.map((a) => [a, v])) as Record<string, 'none' | 'view' | 'edit'>;
export const ROLES: Role[] = [
  { id: 'r1', name: 'Owner / Admin', description: 'Everything, including settings and users', perms: all('edit') },
  { id: 'r2', name: 'Sales Manager', description: 'Team, stockists and doctor coverage', perms: { ...all('view'), 'Field Force': 'edit', Doctors: 'edit', Stockists: 'edit', Accounts: 'none', Settings: 'none', Audit: 'none' } },
  { id: 'r3', name: 'Accounts', description: 'Receipts, ledgers, GST export', perms: { ...all('view'), Accounts: 'edit', 'Field Force': 'none', Doctors: 'none', Settings: 'none' } },
  { id: 'r4', name: 'Billing', description: 'Bills, orders, returns and e-way bills', perms: { ...all('none'), 'Command Center': 'view', 'Sales & Billing': 'edit', Inventory: 'view', Stockists: 'view', Reports: 'view' } },
  { id: 'r5', name: 'Inventory', description: 'GRN, batches and adjustments', perms: { ...all('none'), 'Command Center': 'view', Inventory: 'edit', Reports: 'view', Insights: 'view' } },
  { id: 'r6', name: 'Medical Rep (CBO app)', description: 'Own plan, visits, sales and doctors in the CBO app', perms: { ...all('none'), 'Field Force': 'view', Doctors: 'view' } },
];
