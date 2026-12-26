/**
 * Single source of truth for every API path and Socket.io event name used by apps/web.
 * Paths are relative to `env.VITE_API_BASE_URL` (which includes `/api/v1`).
 */
export const API_ENDPOINTS = {
  auth: {
    register: "/auth/register",
    login: "/auth/login",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    me: "/auth/me",
    google: "/auth/google",
    googleCallback: "/auth/google/callback",
  },
  events: {
    list: "/events",
    detail: (eventId: string) => `/events/${eventId}`,
    update: (eventId: string) => `/events/${eventId}`,
    delete: (eventId: string) => `/events/${eventId}`,
    publish: (eventId: string) => `/events/${eventId}/publish`,
    generateSeats: (eventId: string) => `/events/${eventId}/generate-seats`,
    seatState: (eventId: string) => `/events/${eventId}/seats/state`,
    seatHold: (eventId: string) => `/events/${eventId}/seats/hold`,
  },
  venues: {
    list: "/venues",
    create: "/venues",
    detail: (venueId: string) => `/venues/${venueId}`,
    updateLayout: (venueId: string) => `/venues/${venueId}/layout`,
  },
  orders: {
    checkout: "/orders/checkout",
    detail: (orderId: string) => `/orders/${orderId}`,
    myOrders: "/users/me/orders",
    myOrderDetail: (orderId: string) => `/users/me/orders/${orderId}`,
  },
  tickets: {
    myTickets: "/users/me/tickets",
    dynamicQr: (ticketId: string) => `/tickets/${ticketId}/dynamic-qr`,
    rotateKey: (ticketId: string) => `/tickets/${ticketId}/rotate-key`,
  },
  users: {
    profile: "/users/me/profile",
  },
  organizer: {
    applications: "/organizer/applications",
    myApplication: "/organizer/applications/me",
    gateStaff: "/organizer/gate-staff",
    gateStaffMember: (staffId: string) => `/organizer/gate-staff/${staffId}`,
    analytics: (eventId: string) => `/organizer/analytics/${eventId}`,
  },
  gate: {
    scan: "/gate/scan",
    metrics: "/gate/metrics",
  },
  resale: {
    listings: "/resale/listings",
    listing: (listingId: string) => `/resale/listings/${listingId}`,
    purchase: (listingId: string) => `/resale/listings/${listingId}/purchase`,
  },
  admin: {
    overview: "/admin/overview",
    organizerApplications: "/admin/organizer-applications",
    users: "/admin/users",
    orders: "/admin/orders",
    tickets: "/admin/tickets",
    flagOrder: (orderId: string) => `/admin/orders/${orderId}/flag`,
    revokeTicket: (ticketId: string) => `/admin/tickets/${ticketId}`,
    approveOrganizer: (userId: string) => `/admin/organizers/${userId}/approve`,
    rejectOrganizer: (userId: string) => `/admin/organizers/${userId}/reject`,
    suspendUser: (userId: string) => `/admin/users/${userId}/suspend`,
    commission: "/admin/settings/commission",
    auditLogs: "/admin/audit-logs",
  },
  search: {
    events: "/search/events",
    suggest: "/search/suggest",
  },
  media: {
    uploadUrl: "/media/upload-url",
  },
} as const;

export const SOCKET_EVENTS = {
  roomJoin: "room:join",
  roomLeave: "room:leave",
  seatState: "seat:state",
} as const;

export function eventRoomName(eventId: string): string {
  return `event:${eventId}`;
}
