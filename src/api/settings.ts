import { http } from './http';
import type { Settings } from '../types';

export const settingsApi = {
  get: () => http.get<Settings>('/settings'),
  update: (body: Settings) => http.put<Settings>('/settings', body),
};
