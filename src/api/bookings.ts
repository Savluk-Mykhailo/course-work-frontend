import { http } from './http';
import type { Booking } from '../types';

export const bookingsApi = {
  create: (body: { session_id: number; client_id: number }) => http.post<Booking>('/bookings', body),
  attend: (id: number) => http.post<Booking>(`/bookings/${id}/attend`),
};
