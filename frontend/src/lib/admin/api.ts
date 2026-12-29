import { API_BASE_URL } from "@/lib/env";
import { apiRequest } from "@/lib/services/http";

export const adminApi = {
  // Dashboard
  getDashboard: (token: string) =>
    apiRequest<{
      counts: {
        orders: number;
        pending_orders: number;
        products: number;
        low_stock_products: number;
        news: number;
        players: number;
        matches: number;
        messages: number;
      };
      recent_orders: Array<{
        id: number;
        order_number: string;
        customer_name: string;
        customer_email: string;
        total_npr: number;
        status: string;
        created_at: string;
      }>;
    }>("/admin/dashboard", { token }),

  // Orders
  getOrders: (token: string, status?: string) =>
    apiRequest<Array<Record<string, unknown>>>(
      `/admin/orders${status ? `?status=${encodeURIComponent(status)}` : ""}`,
      { token },
    ),
  getOrder: (token: string, id: number) =>
    apiRequest<Record<string, unknown>>(`/admin/orders/${id}`, { token }),
  updateOrderStatus: (token: string, id: number, status: string, note?: string) =>
    apiRequest<Record<string, unknown>>(`/admin/orders/${id}/status`, {
      method: "PATCH",
      token,
      body: { status, note },
    }),

  // Products
  getProducts: (token: string) => apiRequest<Array<Record<string, unknown>>>("/admin/products", { token }),
  createProduct: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/products", { method: "POST", token, body: data }),
  updateProduct: (token: string, id: number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/products/${id}`, { method: "PUT", token, body: data }),
  deleteProduct: (token: string, id: number) =>
    apiRequest(`/admin/products/${id}`, { method: "DELETE", token }),

  // News
  getNews: (token: string) => apiRequest<Array<Record<string, unknown>>>("/admin/news", { token }),
  createNews: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/news", { method: "POST", token, body: data }),
  updateNews: (token: string, id: number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/news/${id}`, { method: "PUT", token, body: data }),
  deleteNews: (token: string, id: number) =>
    apiRequest(`/admin/news/${id}`, { method: "DELETE", token }),

  // Squad
  getPlayers: (token: string) => apiRequest<Array<Record<string, unknown>>>("/admin/players", { token }),
  createPlayer: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/players", { method: "POST", token, body: data }),
  updatePlayer: (token: string, id: number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/players/${id}`, { method: "PUT", token, body: data }),
  deletePlayer: (token: string, id: number) =>
    apiRequest(`/admin/players/${id}`, { method: "DELETE", token }),

  // Matches
  getMatches: (token: string) => apiRequest<Array<Record<string, unknown>>>("/admin/matches", { token }),
  createMatch: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/matches", { method: "POST", token, body: data }),
  updateMatch: (token: string, id: number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/matches/${id}`, { method: "PUT", token, body: data }),
  deleteMatch: (token: string, id: number) =>
    apiRequest(`/admin/matches/${id}`, { method: "DELETE", token }),

  // Club
  getClub: (token: string) => apiRequest<Record<string, unknown>>("/admin/club", { token }),
  updateClubProfile: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/club", { method: "PUT", token, body: data }),
  createSponsor: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/club/sponsors", { method: "POST", token, body: data }),
  updateSponsor: (token: string, id: string | number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/club/sponsors/${id}`, { method: "PUT", token, body: data }),
  deleteSponsor: (token: string, id: string | number) =>
    apiRequest(`/admin/club/sponsors/${id}`, { method: "DELETE", token }),
  createBacker: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/club/backers", { method: "POST", token, body: data }),
  updateBacker: (token: string, id: string | number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/club/backers/${id}`, { method: "PUT", token, body: data }),
  deleteBacker: (token: string, id: string | number) =>
    apiRequest(`/admin/club/backers/${id}`, { method: "DELETE", token }),
  createHonour: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/club/honours", { method: "POST", token, body: data }),
  deleteHonour: (token: string, id: string | number) =>
    apiRequest(`/admin/club/honours/${id}`, { method: "DELETE", token }),
  createMilestone: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/club/milestones", { method: "POST", token, body: data }),
  deleteMilestone: (token: string, id: string | number) =>
    apiRequest(`/admin/club/milestones/${id}`, { method: "DELETE", token }),

  // League Results & Upcoming Schedules
  getResults: (token: string) => apiRequest<Array<Record<string, unknown>>>("/admin/league-results", { token }),
  createResult: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/league-results", { method: "POST", token, body: data }),
  updateResult: (token: string, id: string | number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/league-results/${id}`, { method: "PUT", token, body: data }),
  deleteResult: (token: string, id: string | number) =>
    apiRequest(`/admin/league-results/${id}`, { method: "DELETE", token }),

  getSchedules: (token: string) => apiRequest<Array<Record<string, unknown>>>("/admin/upcoming-schedules", { token }),
  createSchedule: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/upcoming-schedules", { method: "POST", token, body: data }),
  updateSchedule: (token: string, id: string | number, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>(`/admin/upcoming-schedules/${id}`, { method: "PUT", token, body: data }),
  deleteSchedule: (token: string, id: string | number) =>
    apiRequest(`/admin/upcoming-schedules/${id}`, { method: "DELETE", token }),

  // Shared Image Upload
  uploadImage: async (token: string, file: File, folder = "general") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    const res = await fetch(`${API_BASE_URL}/admin/upload`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message ?? "Upload failed");
    }
    return json.data as { url: string; path: string };
  },

  // Contact Messages
  getMessages: (token: string) =>
    apiRequest<Array<Record<string, unknown>>>("/admin/contact-messages", { token }),
  deleteMessage: (token: string, id: number) =>
    apiRequest(`/admin/contact-messages/${id}`, { method: "DELETE", token }),

  // Settings
  getSettings: (token: string) => apiRequest<Record<string, unknown>>("/admin/settings", { token }),
  updateSettings: (token: string, data: Record<string, unknown>) =>
    apiRequest<Record<string, unknown>>("/admin/settings", { method: "PUT", token, body: data }),
  uploadSettingFile: async (token: string, file: File, type: "logo" | "favicon") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);
    const res = await fetch(`${API_BASE_URL}/admin/settings/upload`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message ?? "Upload failed");
    }
    return json.data as { url: string; field: string; settings: Record<string, unknown> };
  },
};
