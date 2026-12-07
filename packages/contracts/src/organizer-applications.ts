import { z } from "zod";
import { OrderStatus } from "./orders";

export enum OrganizerApplicationStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
}

export const CreateOrganizerApplicationSchema = z
  .object({
    organizationName: z.string().trim().min(2).max(200),
    contactEmail: z.string().trim().email().max(255),
    venueDescription: z.string().trim().max(2000).optional(),
  })
  .strict();

export type CreateOrganizerApplicationRequest = z.infer<
  typeof CreateOrganizerApplicationSchema
>;

export const OrganizerApplicationResponseSchema = z.object({
  id: z.guid(),
  userId: z.guid(),
  organizationName: z.string(),
  contactEmail: z.string(),
  venueDescription: z.string().nullable().optional(),
  status: z.nativeEnum(OrganizerApplicationStatus),
  rejectionReason: z.string().nullable().optional(),
  createdAt: z.union([z.date(), z.string()]),
  updatedAt: z.union([z.date(), z.string()]),
});

export type OrganizerApplicationResponse = z.infer<
  typeof OrganizerApplicationResponseSchema
>;

export const UserOrderEventSummarySchema = z.object({
  id: z.guid(),
  name: z.string(),
  startTime: z.union([z.date(), z.string()]).nullable().optional(),
});

export const UserOrderSummarySchema = z.object({
  id: z.guid(),
  userId: z.string(),
  eventId: z.guid(),
  totalAmount: z.number().nonnegative(),
  currency: z.string(),
  status: z.nativeEnum(OrderStatus),
  paymentStatus: z.string(),
  paymentGatewayRef: z.string().nullable().optional(),
  event: UserOrderEventSummarySchema.nullable().optional(),
  ticketIds: z.array(z.guid()),
  createdAt: z.union([z.date(), z.string()]),
  updatedAt: z.union([z.date(), z.string()]),
});

export type UserOrderSummary = z.infer<typeof UserOrderSummarySchema>;
