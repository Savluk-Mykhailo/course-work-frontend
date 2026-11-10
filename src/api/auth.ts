import { http } from './http';
import type { AuthResponse, LoginBody, RegisterBody, User } from '../types';

export const authApi = {
  login: (body: LoginBody) => http.post<AuthResponse>('/auth/login', body),
  register: (body: RegisterBody) => http.post<AuthResponse>('/auth/register', body),
  me: () => http.get<User>('/auth/me'),
};
