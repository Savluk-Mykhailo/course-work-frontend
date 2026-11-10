import { http } from './http';
import type { ClientActivityRow, Dashboard, LoadReport, RevenueReport } from '../types';

export const reportsApi = {
  clientActivity: (params: { date_from?: string; date_to?: string }) =>
    http.get<ClientActivityRow[]>('/reports/client-activity', params),
  revenue: (params: { period: 'month' | 'year'; year: number; month?: number }) =>
    http.get<RevenueReport>('/reports/revenue', params),
  load: (params: { date_from?: string; date_to?: string }) => http.get<LoadReport>('/reports/load', params),
  dashboard: () => http.get<Dashboard>('/reports/dashboard'),
};
