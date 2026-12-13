export type HQ = 'Lucknow' | 'Kanpur' | 'Varanasi' | 'Prayagraj' | 'Gorakhpur';
export const HQS: HQ[] = ['Lucknow', 'Kanpur', 'Varanasi', 'Prayagraj', 'Gorakhpur'];

export type PayMode = 'Cheque' | 'NEFT' | 'UPI';

export interface Product {
  id: string;
  name: string;
  short: string;
  form: 'Tab' | 'Cap' | 'Syrup' | 'Inj' | 'Drops' | 'Gel' | 'Sachet';
  pack: string;
  category: string;
  hsn: string;
  gst: 5 | 12 | 18;
  pts: number;
  ptr: number;
  mrp: number;
  reorderLevel: number;
  active: boolean;
}

export interface Batch {
  id: string;
  productId: string;
  batchNo: string;
  mfg: string; // ISO date
  expiry: string; // ISO date
  received: string; // ISO date
  grnId: string;
  receivedQty: number;
  hqQty: number;
}

export interface Stockist {
  id: string;
  name: string;
  city: HQ;
  state: string;
  gstin: string;
  contact: string;
  phone: string;
  creditDays: number;
  onboarded: string;
  mrId: string; // MR credited for this stockist's bills
}

export interface MR {
  id: string;
  name: string;
  hq: HQ;
  phone: string;
  joined: string;
  target: number; // monthly target (₹)
  manager: string;
  status: 'active' | 'not-started';
  device: 'Android' | 'iOS';
}

export type DoctorStatus = 'approved' | 'pending' | 'rejected';
export interface Doctor {
  id: string;
  name: string;
  speciality: string;
  area: string;
  hq: HQ;
  mrId: string;
  cls: 'A' | 'B' | 'C';
  phone: string;
  status: DoctorStatus;
  addedOn: string;
  addedBy: string;
  decidedOn?: string;
  decidedBy?: string;
}

export interface LineItem {
  productId: string;
  batchId: string;
  qty: number;
  free?: number;
  rate: number; // PTS used
  disc: number; // %
}

export interface Invoice {
  id: string;
  no: string;
  date: string; // ISO datetime
  partyType: 'stockist' | 'doctor';
  partyId: string;
  mrId: string;
  orderIds: string[];
  items: LineItem[];
  placeOfSupply: string;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  dueDate: string;
  createdBy: string;
  status: 'open' | 'cancelled';
}

export interface OrderItem {
  productId: string;
  qty: number;
  rate: number; // PTR (doctor) or PTS (stockist)
  disc: number;
}
export interface Order {
  id: string;
  no: string;
  date: string;
  mrId: string;
  partyType: 'stockist' | 'doctor';
  partyId: string;
  items: OrderItem[];
  value: number;
  status: 'pending' | 'billed';
  invoiceId?: string;
  source: 'cbo' | 'phone';
}

export interface SecondarySale {
  id: string;
  date: string;
  mrId: string;
  stockistId: string;
  doctorId: string;
  items: { productId: string; qty: number; ptr: number; disc: number }[];
  units: number;
  value: number;
  source: 'cbo' | 'stockist-report';
}

export interface Receipt {
  id: string;
  no: string;
  date: string;
  partyId: string;
  amount: number;
  mode: PayMode;
  ref: string;
  bank: string;
  allocations: { invoiceId: string; amount: number }[];
  by: string;
}

export interface GRN {
  id: string;
  no: string;
  date: string;
  supplierInvoice: string;
  items: { productId: string; batchId: string; qty: number; rate: number }[];
  value: number; // incl GST
}

export interface SupplierPayment {
  id: string;
  no: string;
  date: string;
  amount: number;
  mode: PayMode;
  ref: string;
  grnIds: string[];
}

export interface Adjustment {
  id: string;
  no: string;
  date: string;
  batchId: string;
  qty: number; // + or -
  reason: 'Breakage' | 'Expired' | 'Physical count' | 'Sample issue' | 'Return to manufacturer';
  note: string;
  by: string;
}

export interface SalesReturn {
  id: string;
  no: string;
  date: string;
  invoiceId: string;
  partyId: string;
  items: { productId: string; batchId: string; qty: number; rate: number }[];
  amount: number;
  reason: string;
  noteId: string;
}

export interface Note {
  id: string;
  no: string;
  kind: 'credit' | 'debit';
  date: string;
  partyId: string;
  amount: number;
  reason: string;
  linked?: string;
}

export interface Challan {
  id: string;
  no: string;
  date: string;
  kind: 'Sample' | 'Delivery';
  toType: 'mr' | 'stockist';
  toId: string;
  items: { productId: string; qty: number }[];
  status: 'Issued' | 'Delivered' | 'Converted';
}

export interface EwayBill {
  id: string;
  ewbNo: string;
  invoiceId: string;
  date: string;
  vehicle: string;
  distanceKm: number;
  validTill: string;
  status: 'Active' | 'Expired' | 'Cancelled';
}

export type Outcome = 'sale' | 'nosale' | 'gift' | 'visit';
export interface Visit {
  id: string;
  date: string; // ISO datetime
  mrId: string;
  doctorId: string;
  outcome: Outcome;
  planned: boolean;
  gift?: string;
  photo?: boolean;
  note?: string;
  synced: boolean;
}

export interface TourPlan {
  id: string;
  mrId: string;
  date: string; // ISO date
  area: string;
  doctorIds: string[];
  status: 'Approved' | 'Submitted' | 'Draft';
}

export interface Statement {
  id: string;
  stockistId: string;
  month: string; // yyyy-MM
  status: 'settled' | 'pending';
  settledOn?: string;
  settledBy?: string;
}

export type AuditKind = 'change' | 'login' | 'approval' | 'export';
export type AuditArea = 'Billing' | 'Inventory' | 'Accounts' | 'Doctors' | 'Masters' | 'Stockists' | 'Field' | 'Login' | 'Reports' | 'System';
export interface AuditEntry {
  id: string;
  ts: string;
  who: string;
  initials: string;
  role: string;
  area: AuditArea;
  kind: AuditKind;
  action: string;
  target: string;
  change: string;
  before?: string;
  after?: string;
}

export interface User {
  id: string;
  name: string;
  initials: string;
  role: string;
  email: string;
  lastActive: string;
  status: 'Active' | 'Invited';
}

export interface Role {
  id: string;
  name: string;
  description: string;
  perms: Record<string, 'none' | 'view' | 'edit'>;
}

export interface ScheduledReport {
  id: string;
  reportId: string;
  every: string;
  to: string;
  format: 'Excel' | 'PDF';
  next: string;
  active: boolean;
}

export interface Company {
  name: string;
  gstin: string;
  dl: string;
  address: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  invoicePrefix: string;
  creditDays: number;
  bank: string;
  terms: string;
  launched: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  gstin: string;
  address: string;
  contact: string;
  phone: string;
  terms: string;
  leadDays: number;
}

export interface DB {
  company: Company;
  manufacturer: Manufacturer;
  products: Product[];
  batches: Batch[];
  stockists: Stockist[];
  mrs: MR[];
  doctors: Doctor[];
  invoices: Invoice[];
  orders: Order[];
  secondary: SecondarySale[];
  receipts: Receipt[];
  grns: GRN[];
  supplierPayments: SupplierPayment[];
  adjustments: Adjustment[];
  returns: SalesReturn[];
  notes: Note[];
  challans: Challan[];
  eways: EwayBill[];
  visits: Visit[];
  tours: TourPlan[];
  statements: Statement[];
  audit: AuditEntry[];
  users: User[];
  roles: Role[];
  scheduled: ScheduledReport[];
  /** stockistId -> productId -> units */
  stockistStock: Record<string, Record<string, number>>;
  counters: { invoice: number; order: number; receipt: number; grn: number; misc: number };
}
