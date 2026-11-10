import { http } from './http';
import type { TariffPlan, TariffPlanInput } from '../types';

export const plansApi = {
  list: (activeOnly = false) => http.get<TariffPlan[]>('/plans', { active_only: activeOnly || undefined }),
  create: (body: TariffPlanInput) => http.post<TariffPlan>('/plans', body),
  update: (id: number, body: TariffPlanInput) => http.put<TariffPlan>(`/plans/${id}`, body),
  remove: (id: number) => http.del(`/plans/${id}`),
};
