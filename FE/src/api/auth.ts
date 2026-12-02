import { api } from "./api";

export type CurrentUser = {
  id: string;
  username: string;
  createdAt: string;
};

export type LoginData = {
  username: string;
  password: string;
};

export async function getCurrentUser() {
  const response = await api.get<{ user: CurrentUser }>("/auth/me");
  return response.data.user;
}

export async function login(data: LoginData) {
  const response = await api.post<{ message: string }>("/auth/login", data);
  return response.data;
}

export async function register(data: LoginData) {
  const response = await api.post<{ message: string }>("/auth/register", data);
  return response.data;
}

export async function logout() {
  await api.post<{ message: string }>("/auth/logout");
}
