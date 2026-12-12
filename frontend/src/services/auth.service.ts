import { apiRequest } from "@/services/api";
import { AuthResponse, DashboardStats, LoginPayload, RegisterPayload, User } from "@/types/auth";

export const authService = {
  login(payload: LoginPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      skipUnauthorizedCallback: true,
    });
  },

  register(payload: RegisterPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      skipUnauthorizedCallback: true,
    });
  },

  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/api/auth/logout", {
      method: "POST",
      skipUnauthorizedCallback: true,
    });
  },

  getMe(): Promise<User> {
    return apiRequest<User>("/api/auth/me", {
      method: "GET",
      skipUnauthorizedCallback: true,
    });
  },

  getDashboardStats(): Promise<DashboardStats> {
    return apiRequest<DashboardStats>("/api/dashboard/stats", {
      method: "GET",
    });
  },

  forgotPassword(email: string): Promise<{ message: string; simulated_notice: string }> {
    return apiRequest<{ message: string; simulated_notice: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
      skipUnauthorizedCallback: true,
    });
  },
};
