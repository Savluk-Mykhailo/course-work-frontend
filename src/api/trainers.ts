import { http } from './http';
import type { Client, Trainer, TrainerInput, WorkSlotInput } from '../types';

export const trainersApi = {
  list: () => http.get<Trainer[]>('/trainers'),
  get: (id: number) => http.get<Trainer>(`/trainers/${id}`),
  create: (body: TrainerInput) => http.post<Trainer>('/trainers', body),
  update: (id: number, body: TrainerInput) => http.put<Trainer>(`/trainers/${id}`, body),
  remove: (id: number) => http.del(`/trainers/${id}`),
  setSchedule: (id: number, slots: WorkSlotInput[]) => http.put<Trainer>(`/trainers/${id}/schedule`, slots),
  clients: (id: number) => http.get<Client[]>(`/trainers/${id}/clients`),
};
