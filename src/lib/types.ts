export type User = {
  id: number;
  username: string;
  displayName: string;
  salonName: string;
  role: string;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  notes: string | null;
  preferredService: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Service = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Sale = {
  id: string;
  invoiceNo: string;
  customerId: string | null;
  serviceId: string | null;
  amount: number;
  paymentMethod: "cash" | "easypaisa" | "jazzcash" | "card" | string;
  status: "completed" | "pending" | "cancelled" | string;
  soldAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Expense = {
  id: string;
  title: string;
  category: string;
  amount: number;
  incurredAt: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Target = {
  id: string;
  kind: "electricity" | "shop" | string;
  label: string;
  amount: number;
  conditionText: string;
  reminderTime: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TargetLog = {
  id: string;
  targetId: string;
  businessDate: string;
  amountReserved: number;
  status: "reserved" | "partial" | "skipped" | string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Activity = {
  id: string;
  action: string;
  entity: string;
  detail: string;
  createdAt: string;
};

export type AppData = {
  customers: Customer[];
  services: Service[];
  sales: Sale[];
  expenses: Expense[];
  targets: Target[];
  targetLogs: TargetLog[];
  activities: Activity[];
};

export type ResourceName = "customers" | "services" | "sales" | "expenses" | "targets";
export type ViewName = ResourceName | "dashboard" | "target-logs" | "reports" | "settings";
export type MutationMethod = "POST" | "PATCH" | "DELETE";
export type OutboxItem = {
  key: string;
  resource: ResourceName | "target-logs";
  method: MutationMethod;
  id?: string;
  body?: Record<string, unknown>;
  queuedAt: string;
};
