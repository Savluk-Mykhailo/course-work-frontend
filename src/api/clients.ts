import { http } from './http';
import type { Booking, Client, ClientInput, Membership, Page, Visit } from '../types';

export const clientsApi = {
  list: (params: { search?: string; page?: number; size?: number }) => http.get<Page<Client>>('/clients', params),
  get: (id: number) => http.get<Client>(`/clients/${id}`),
  create: (body: ClientInput) => http.post<Client>('/clients', body),
  update: (id: number, body: ClientInput) => http.put<Client>(`/clients/${id}`, body),
  remove: (id: number) => http.del(`/clients/${id}`),
  visits: (id: number) => http.get<Visit[]>(`/clients/${id}/visits`),
  memberships: (id: number) => http.get<Membership[]>(`/clients/${id}/memberships`),
  bookings: (id: number) => http.get<Booking[]>(`/clients/${id}/bookings`),
};
