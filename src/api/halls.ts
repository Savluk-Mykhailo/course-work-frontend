import { http } from './http';
import type { Hall, HallInput } from '../types';

export const hallsApi = {
  list: () => http.get<Hall[]>('/halls'),
  create: (body: HallInput) => http.post<Hall>('/halls', body),
  update: (id: number, body: HallInput) => http.put<Hall>(`/halls/${id}`, body),
  remove: (id: number) => http.del(`/halls/${id}`),
};
