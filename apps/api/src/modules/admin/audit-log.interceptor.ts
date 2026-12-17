import {
  Injectable,
  Optional,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { AuditService } from "./audit.service";

interface BusinessAuditMapping {
  action: string;
  entityType: string;
  summary: string;
}

function mapRouteToBusinessActivity(
  method: string,
  routePath: string,
): BusinessAuditMapping | null {
  const normalized = routePath.toLowerCase();

  if (normalized.includes("/organizer/applications")) {
    return {
      action: "PARTNER_APPLICATION_SUBMITTED",
      entityType: "OrganizerApplication",
      summary: "Submitted an organizer partner application.",
    };
  }
  if (normalized.includes("/organizer/gate-staff")) {
    if (method === "POST") {
      return {
        action: "GATE_STAFF_CREATED",
        entityType: "GateStaff",
        summary: "Provisioned a new gate staff scanner account.",
      };
    }
    return {
      action: "GATE_STAFF_UPDATED",
      entityType: "GateStaff",
      summary: "Updated gate staff scanner account status.",
    };
  }
  if (normalized.includes("/resale/listings")) {
    if (normalized.includes("/purchase")) {
      return {
        action: "RESALE_LISTING_PURCHASED",
        entityType: "ResaleListing",
        summary: "Purchased a ticket on the resale marketplace.",
      };
    }
    if (method === "POST") {
      return {
        action: "RESALE_LISTING_CREATED",
        entityType: "ResaleListing",
        summary: "Listed a ticket on the resale marketplace.",
      };
    }
    return {
      action: "RESALE_LISTING_UPDATED",
      entityType: "ResaleListing",
      summary: "Withdrew or updated a resale listing.",
    };
  }

  return null;
}

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(@Optional() private readonly auditService?: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest();
    const method = req?.method;

    const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
    if (!isMutation || !this.auditService) {
      return next.handle();
    }

    const fullPath = `${req.baseUrl || ""}${req.route?.path || req.path || req.url || ""}`;
    const mapped = mapRouteToBusinessActivity(method, fullPath);
    if (!mapped) {
      return next.handle();
    }

    const user = req.user || {
      id: "anonymous",
      userId: "anonymous",
      role: "ANONYMOUS",
    };
    const actorId = user.id || user.userId || user.email || "anonymous";
    const actorRole = user.role || "ANONYMOUS";
    const ipAddress =
      req.headers?.["x-forwarded-for"] ||
      req.socket?.remoteAddress ||
      req.ip ||
      null;

    const entityId =
      req.params?.id ||
      req.params?.listingId ||
      req.params?.staffId ||
      req.params?.orderId ||
      req.params?.ticketId ||
      req.params?.userId ||
      req.params?.eventId ||
      "N/A";

    return next.handle().pipe(
      tap({
        next: (responseBody) => {
          this.auditService
            ?.recordLog({
              actorId: String(actorId),
              actorRole: String(actorRole),
              action: mapped.action,
              entityType: mapped.entityType,
              entityId: String(entityId),
              summary: mapped.summary,
              ipAddress: typeof ipAddress === "string" ? ipAddress : null,
              afterState:
                responseBody && typeof responseBody === "object"
                  ? (responseBody as Record<string, unknown>)
                  : null,
            })
            ?.catch(() => {
              // Non-blocking interceptor failure suppression
            });
        },
      }),
    );
  }
}
