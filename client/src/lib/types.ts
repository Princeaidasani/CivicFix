export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  username: string;
  name: string;
  role: 'citizen' | 'authority' | 'admin';
}

export interface User {
  id: number;
  email: string;
  username: string;
  name: string;
  role: 'citizen' | 'authority' | 'admin';
  createdAt: string;
}

export type AuthError = {
  message: string;
  field?: string;
} 