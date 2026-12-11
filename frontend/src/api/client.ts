import type { AuthResponse, Booking, EventItem, EventPayload, SearchFilters } from './types';

const BASE_URL = import.meta.env.VITE_API_URL ?? '';
const TOKEN_KEY = 'ticketly.token';

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

let unauthorizedHandler: () => void = () => {};
/** Lets the auth layer log the user out when the API rejects their token. */
export const onUnauthorized = (handler: () => void) => {
  unauthorizedHandler = handler;
};

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = tokenStore.get();
  const response = await fetch(`${BASE_URL}/api${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler();
    throw new ApiError(response.status, data.error ?? `Request failed (${response.status})`);
  }
  return data as T;
}

const toQuery = (filters: SearchFilters) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, value);
  });
  return params.toString();
};

export const api = {
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: { name, email, password } }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),

  listEvents: () => request<EventItem[]>('/events'),
  searchEvents: (filters: SearchFilters) => request<EventItem[]>(`/events/search?${toQuery(filters)}`),
  createEvent: (event: EventPayload) => request<EventItem>('/events', { method: 'POST', body: event }),
  updateEvent: (id: number, event: Partial<EventPayload>) =>
    request<EventItem>(`/events/${id}`, { method: 'PUT', body: event }),
  deleteEvent: (id: number) => request<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<EventItem>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  book: (eventId: number, tickets: number) =>
    request<Booking>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: number) => request<Booking>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
