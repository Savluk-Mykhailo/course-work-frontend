import { http } from './http';
import type { Booking, Session, SessionFilter, SessionInput } from '../types';

export const sessionsApi = {
  list: (filter: SessionFilter) => http.get<Session[]>('/sessions', { ...filter }),
  create: (body: SessionInput) => http.post<Session>('/sessions', body),
  update: (id: number, body: SessionInput) => http.put<Session>(`/sessions/${id}`, body),
  remove: (id: number) => http.del(`/sessions/${id}`),
  bookings: (id: number) => http.get<Booking[]>(`/sessions/${id}/bookings`),
};
