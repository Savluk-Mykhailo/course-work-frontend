import { http } from './http';
import type { Visit } from '../types';

export const visitsApi = {
  checkIn: (clientId: number) => http.post<Visit>('/visits', { client_id: clientId }),
  list: (params: { date_from?: string; date_to?: string }) => http.get<Visit[]>('/visits', params),
};
