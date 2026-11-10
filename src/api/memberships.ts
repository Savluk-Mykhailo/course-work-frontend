import { http } from './http';
import type { Membership } from '../types';

export const membershipsApi = {
  create: (body: { client_id: number; plan_id: number; start_date?: string }) => http.post<Membership>('/memberships', body),
  freeze: (id: number) => http.post<Membership>(`/memberships/${id}/freeze`),
  unfreeze: (id: number) => http.post<Membership>(`/memberships/${id}/unfreeze`),
};
