// Types mirroring API_CONTRACT.md

export type Role = 'admin' | 'client';

export interface User {
  id: number;
  email: string;
  role: Role;
  client_id: number | null;
}

export interface AuthResponse {
  access_token: string;
  token_type: 'bearer';
  user: User;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface RegisterBody {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  birth_date: string;
}

export type MembershipStatus = 'active' | 'expired' | 'exhausted' | 'frozen';

export interface Membership {
  id: number;
  client_id: number;
  plan_id: number;
  plan_name: string;
  start_date: string;
  end_date: string;
  visits_left: number | null;
  status: MembershipStatus;
  price_paid: number;
  days_left: number;
}

export interface Client {
  id: number;
  full_name: string;
  birth_date: string;
  age: number;
  phone: string;
  email: string;
  created_at: string;
  active_membership: Membership | null;
  visits_last_30d: number;
}

export interface ClientInput {
  full_name: string;
  birth_date: string;
  phone: string;
  email: string;
}

export interface Page<T> {
  items: T[];
  total: number;
}

export type PlanKind = 'single' | 'monthly' | 'quarterly' | 'yearly' | 'pack';

export interface TariffPlan {
  id: number;
  name: string;
  kind: PlanKind;
  duration_days: number;
  visits_limit: number | null;
  price: number;
  is_active: boolean;
  description: string;
}

export type TariffPlanInput = Omit<TariffPlan, 'id'>;

export interface Visit {
  id: number;
  client_id: number;
  client_name: string;
  membership_id: number;
  checked_in_at: string;
}

export interface WorkSlot {
  id: number;
  weekday: number; // 0 = Mon
  start_time: string;
  end_time: string;
}

export type WorkSlotInput = Omit<WorkSlot, 'id'>;

export interface Trainer {
  id: number;
  full_name: string;
  specialization: string;
  phone: string;
  bio: string;
  schedule: WorkSlot[];
  client_count: number;
}

export interface TrainerInput {
  full_name: string;
  specialization: string;
  phone: string;
  bio: string;
}

export interface Hall {
  id: number;
  name: string;
  capacity: number;
}

export type HallInput = Omit<Hall, 'id'>;

export type SessionKind = 'group' | 'individual';

export interface Session {
  id: number;
  kind: SessionKind;
  title: string;
  trainer_id: number;
  trainer_name: string;
  hall_id: number;
  hall_name: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  booked_count: number;
}

export interface SessionInput {
  kind: SessionKind;
  title: string;
  trainer_id: number;
  hall_id: number;
  starts_at: string;
  ends_at: string;
  capacity: number;
}

export interface SessionFilter {
  date_from?: string;
  date_to?: string;
  trainer_id?: number;
  hall_id?: number;
  kind?: SessionKind;
}

export type BookingStatus = 'booked' | 'cancelled' | 'attended';

export interface Booking {
  id: number;
  session_id: number;
  client_id: number;
  client_name: string;
  status: BookingStatus;
  created_at: string;
  session: Session;
}

export type NotificationKind = 'membership_expiring' | 'membership_expired' | 'info';

export interface Notification {
  id: number;
  client_id: number;
  client_name: string;
  kind: NotificationKind;
  message: string;
  created_at: string;
  is_read: boolean;
}

export interface Payment {
  id: number;
  client_id: number;
  membership_id: number;
  amount: number;
  paid_at: string;
}

export interface Settings {
  notify_days_before: number;
  club_name: string;
}

// Reports
export interface ClientActivityRow {
  client_id: number;
  full_name: string;
  phone: string;
  membership_status: MembershipStatus | null;
  plan_name: string | null;
  end_date: string | null;
  visits_count: number;
  last_visit_at: string | null;
}

export interface RevenueReport {
  period: 'month' | 'year';
  year: number;
  month: number | null;
  total: number;
  by_plan: { plan_name: string; count: number; amount: number }[];
  by_bucket: { label: string; amount: number }[];
}

export interface LoadReport {
  trainers: { trainer_id: number; name: string; by_weekday: number[]; booked_total: number }[];
  halls: { hall_id: number; name: string; by_weekday: number[]; occupancy_pct: number }[];
}

export interface Dashboard {
  active_clients: number;
  visits_today: number;
  revenue_month: number;
  expiring_7d: number;
  sessions_today: number;
}
