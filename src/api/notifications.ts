import { http } from './http';
import type { Notification } from '../types';

export const notificationsApi = {
  list: (clientId?: number) => http.get<Notification[]>('/notifications', { client_id: clientId }),
  runExpiryCheck: () => http.post<{ created: number }>('/notifications/run-expiry-check'),
};
