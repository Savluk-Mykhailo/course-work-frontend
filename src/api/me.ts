import { http } from './http';
import type { Booking, Client, Membership, Notification, Visit } from '../types';

export const meApi = {
  profile: () => http.get<Client>('/me/profile'),
  memberships: () => http.get<Membership[]>('/me/memberships'),
  visits: () => http.get<Visit[]>('/me/visits'),
  bookings: () => http.get<Booking[]>('/me/bookings'),
  book: (sessionId: number) => http.post<Booking>('/me/bookings', { session_id: sessionId }),
  cancel: (bookingId: number) => http.post<Booking>(`/me/bookings/${bookingId}/cancel`),
  notifications: () => http.get<Notification[]>('/me/notifications'),
  markRead: (id: number) => http.post<Notification>(`/me/notifications/${id}/read`),
};
