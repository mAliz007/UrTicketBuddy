import * as crypto from "crypto";
import mongoose from "mongoose";
import { loadEnv } from "@urticketbuddy/config";
import { SeatState, UserRole } from "@urticketbuddy/contracts";
import {
  AppDataSource,
  Event,
  EventSeat,
  GateScan,
  LedgerEntry,
  Order,
  OrderItem,
  OrganizerApplication,
  PlatformSetting,
  ResaleListing,
  Ticket,
  TicketTier,
  User,
  Venue,
} from "./index";

const TENANT_1_ID = "10000000-0000-4000-8000-000000000001";
const TENANT_2_ID = "10000000-0000-4000-8000-000000000002";

const VENUE_LAHORE_ID = "20000000-0000-4000-8000-000000000001";
const VENUE_KARACHI_ID = "20000000-0000-4000-8000-000000000002";
const VENUE_ISLAMABAD_ID = "20000000-0000-4000-8000-000000000003";

const LAYOUT_LAHORE_MONGO_ID = "676000000000000000000001";
const LAYOUT_KARACHI_MONGO_ID = "676000000000000000000002";
const LAYOUT_ISLAMABAD_MONGO_ID = "676000000000000000000003";

const EVENT_1_ID = "30000000-0000-4000-8000-000000000001";
const EVENT_2_ID = "30000000-0000-4000-8000-000000000002";
const EVENT_3_ID = "30000000-0000-4000-8000-000000000003";
const EVENT_4_ID = "30000000-0000-4000-8000-000000000004";
const EVENT_5_ID = "30000000-0000-4000-8000-000000000005";
const EVENT_6_ID = "30000000-0000-4000-8000-000000000006";

const ARGON2_MEMORY_MIB = 19456;
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;

type CryptoWithArgon2 = typeof crypto & {
  argon2Sync?: (
    algorithm: "argon2id" | "argon2i" | "argon2d",
    options: {
      message: Buffer | string;
      nonce: Buffer;
      parallelism: number;
      tagLength: number;
      memory: number;
      passes: number;
    },
  ) => Buffer;
};

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const cryptoExt = crypto as CryptoWithArgon2;
  const derived =
    typeof cryptoExt.argon2Sync === "function"
      ? cryptoExt.argon2Sync("argon2id", {
          message: Buffer.from(password, "utf8"),
          nonce: salt,
          parallelism: ARGON2_PARALLELISM,
          tagLength: ARGON2_TAG_LENGTH,
          memory: ARGON2_MEMORY_MIB,
          passes: ARGON2_PASSES,
        })
      : crypto.scryptSync(password, salt, ARGON2_TAG_LENGTH, {
          N: 16384,
          r: 8,
          p: 1,
        });

  const saltB64 = salt.toString("base64").replace(/=+$/, "");
  const hashB64 = derived.toString("base64").replace(/=+$/, "");
  return `$argon2id$v=19$m=${ARGON2_MEMORY_MIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${saltB64}$${hashB64}`;
}

async function upsertUser(params: {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: UserRole;
  organizerTenantId?: string | null;
  isSuspended?: boolean;
}) {
  const userRepo = AppDataSource.getRepository(User);
  const existing = await userRepo.findOne({ where: { email: params.email } });

  if (existing) {
    if (process.env.SEED_OVERWRITE !== "true") {
      return existing;
    }
    existing.firstName = params.firstName;
    existing.lastName = params.lastName;
    existing.role = params.role;
    existing.organizerTenantId = params.organizerTenantId ?? null;
    existing.passwordHash = hashPassword(params.password);
    existing.isSuspended = params.isSuspended ?? false;
    return userRepo.save(existing);
  }

  const created = userRepo.create({
    email: params.email,
    firstName: params.firstName,
    lastName: params.lastName,
    role: params.role,
    organizerTenantId: params.organizerTenantId ?? null,
    passwordHash: hashPassword(params.password),
    isSuspended: params.isSuspended ?? false,
  });
  return userRepo.save(created);
}

interface VenueSeedDef {
  id: string;
  organizerId: string;
  name: string;
  location: string;
  layoutMongoId: string;
  dimensions: { width: number; height: number };
  stageLabel: string;
  sections: Array<{
    id: string;
    name: string;
    rows: number;
    columns: number;
    origin: { x: number; y: number };
  }>;
}

function buildSeatDefs(sections: VenueSeedDef["sections"]) {
  const rowLabels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const result: Array<{
    seatId: string;
    x: number;
    y: number;
    isVip: boolean;
  }> = [];

  for (let sIdx = 0; sIdx < sections.length; sIdx += 1) {
    const sec = sections[sIdx];
    for (let r = 0; r < sec.rows; r += 1) {
      const rowChar = rowLabels[r] ?? `R${r + 1}`;
      const isVip = sIdx === 0 && r < Math.ceil(sec.rows / 2);
      for (let c = 1; c <= sec.columns; c += 1) {
        result.push({
          seatId: `${sec.id}-${rowChar}-${c}`,
          x: sec.origin.x + (c - 1) * 40,
          y: sec.origin.y + r * 40,
          isVip,
        });
      }
    }
  }
  return result;
}

async function seedDev() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  if (process.env.SEED_RESET === "true") {
    console.info(
      "SEED_RESET=true — clearing old domain records before seeding...",
    );
    // Delete in FK-safe order; preserve append-only audit_logs and RBAC roles/role_permissions
    const tablesToReset = [
      "gate_scans",
      "ledger_entries",
      "resale_listings",
      "tickets",
      "order_items",
      "orders",
      "event_seats",
      "ticket_tiers",
      "events",
      "venues",
      "organizer_applications",
      "refresh_tokens",
      "users",
    ];
    for (const table of tablesToReset) {
      await AppDataSource.query(`DELETE FROM "${table}"`).catch((err) => {
        console.warn(
          `Skipping reset of "${table}":`,
          err instanceof Error ? err.message : String(err),
        );
      });
    }

    const mongoUriReset = process.env.MONGO_URI || loadEnv().MONGO_URI;
    try {
      await mongoose.connect(mongoUriReset, { serverSelectionTimeoutMS: 3000 });
      await mongoose.connection.collection("venue_layouts").deleteMany({});
    } catch (mongoErr) {
      console.warn(
        "Skipping Mongo venue_layouts reset (MongoDB unavailable):",
        mongoErr instanceof Error ? mongoErr.message : String(mongoErr),
      );
    } finally {
      await mongoose.disconnect().catch(() => undefined);
    }
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "MoeezAdmin@2026!";
  const defaultPassword = process.env.SEED_DEV_PASSWORD || "TicketBuddy@2026!";

  // 1. Seed Users across all roles
  await upsertUser({
    email: "moeez@ticketbuddy.com",
    firstName: "Abdul",
    lastName: "Moeez",
    password: adminPassword,
    role: UserRole.ADMIN,
    organizerTenantId: null,
  });

  await upsertUser({
    email: "organizer@ticketbuddy.com",
    firstName: "Arena",
    lastName: "Organizer",
    password: defaultPassword,
    role: UserRole.ORGANIZER,
    organizerTenantId: TENANT_1_ID,
  });

  await upsertUser({
    email: "organizer2@ticketbuddy.com",
    firstName: "Karachi",
    lastName: "Live",
    password: defaultPassword,
    role: UserRole.ORGANIZER,
    organizerTenantId: TENANT_2_ID,
  });

  const gate1 = await upsertUser({
    email: "gate@ticketbuddy.com",
    firstName: "Turnstile",
    lastName: "Scanner",
    password: defaultPassword,
    role: UserRole.GATE_STAFF,
    organizerTenantId: TENANT_1_ID,
  });

  await upsertUser({
    email: "gate2@ticketbuddy.com",
    firstName: "Expo",
    lastName: "Gate",
    password: defaultPassword,
    role: UserRole.GATE_STAFF,
    organizerTenantId: TENANT_2_ID,
  });

  const customer1 = await upsertUser({
    email: "customer@ticketbuddy.com",
    firstName: "Demo",
    lastName: "Customer",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
  });

  const customer2 = await upsertUser({
    email: "ali.raza@ticketbuddy.com",
    firstName: "Ali",
    lastName: "Raza",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
  });

  const customer3 = await upsertUser({
    email: "sara.khan@ticketbuddy.com",
    firstName: "Sara",
    lastName: "Khan",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
  });

  const customer4 = await upsertUser({
    email: "zainab.malik@ticketbuddy.com",
    firstName: "Zainab",
    lastName: "Malik",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
  });

  const customer5 = await upsertUser({
    email: "omar.farooq@ticketbuddy.com",
    firstName: "Omar",
    lastName: "Farooq",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
  });

  await upsertUser({
    email: "suspended@ticketbuddy.com",
    firstName: "Suspended",
    lastName: "Account",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
    isSuspended: true,
  });

  // 2. Seed Platform Settings
  const settingsRepo = AppDataSource.getRepository(PlatformSetting);
  const existingCommission = await settingsRepo.findOne({
    where: { key: "commission_rate_percent" },
  });
  if (!existingCommission) {
    await settingsRepo.save(
      settingsRepo.create({ key: "commission_rate_percent", value: "10" }),
    );
  }

  // 3. Seed Organizer Applications (Pending, Approved, Rejected)
  const appRepo = AppDataSource.getRepository(OrganizerApplication);
  const seedApps = [
    {
      userId: customer2.id,
      organizationName: "Islamabad Acoustic Collective",
      contactEmail: "bookings@isbacoustic.pk",
      venueDescription:
        "Intimate 500-seat rooftop amphitheater in F-7 Islamabad hosting indie & acoustic nights.",
      status: "PENDING",
      rejectionReason: null,
    },
    {
      userId: customer3.id,
      organizationName: "Karachi Waterfront Events",
      contactEmail: "hello@khiwaterfront.pk",
      venueDescription:
        "Open-air festival grounds at Clifton Beach with full stage & VIP lounge.",
      status: "APPROVED",
      rejectionReason: null,
    },
    {
      userId: customer4.id,
      organizationName: "Pop-up Underground",
      contactEmail: "ops@popupug.pk",
      venueDescription: "Unverified warehouse venue without safety permits.",
      status: "REJECTED",
      rejectionReason:
        "Missing municipal fire & crowd-capacity safety clearance.",
    },
  ];
  for (const appDef of seedApps) {
    const exists = await appRepo.findOne({
      where: {
        userId: appDef.userId,
        organizationName: appDef.organizationName,
      },
    });
    if (!exists) {
      await appRepo.save(appRepo.create(appDef));
    }
  }

  // 4. Seed Venues + Mongo VenueLayouts
  const venueDefs: VenueSeedDef[] = [
    {
      id: VENUE_LAHORE_ID,
      organizerId: TENANT_1_ID,
      name: "Lahore Grand Arena",
      location: "Gulberg, Lahore",
      layoutMongoId: LAYOUT_LAHORE_MONGO_ID,
      dimensions: { width: 900, height: 600 },
      stageLabel: "MAIN STAGE",
      sections: [
        {
          id: "FLOOR-A",
          name: "Floor A",
          rows: 6,
          columns: 12,
          origin: { x: 100, y: 120 },
        },
      ],
    },
    {
      id: VENUE_KARACHI_ID,
      organizerId: TENANT_2_ID,
      name: "Karachi Expo Dome",
      location: "University Rd, Karachi",
      layoutMongoId: LAYOUT_KARACHI_MONGO_ID,
      dimensions: { width: 1000, height: 700 },
      stageLabel: "360 CENTER STAGE",
      sections: [
        {
          id: "VIP-BOX",
          name: "VIP Box",
          rows: 3,
          columns: 10,
          origin: { x: 120, y: 110 },
        },
        {
          id: "MAIN-STAND",
          name: "Main Stand",
          rows: 6,
          columns: 14,
          origin: { x: 80, y: 270 },
        },
      ],
    },
    {
      id: VENUE_ISLAMABAD_ID,
      organizerId: TENANT_1_ID,
      name: "Islamabad Arts Amphitheater",
      location: "Shakarparian, Islamabad",
      layoutMongoId: LAYOUT_ISLAMABAD_MONGO_ID,
      dimensions: { width: 850, height: 550 },
      stageLabel: "AMPHITHEATER STAGE",
      sections: [
        {
          id: "TIER-1",
          name: "Lower Bowl",
          rows: 5,
          columns: 10,
          origin: { x: 120, y: 120 },
        },
      ],
    },
  ];

  const venueRepo = AppDataSource.getRepository(Venue);
  const venuesById = new Map<string, Venue>();
  for (const vDef of venueDefs) {
    let venue = await venueRepo.findOne({ where: { id: vDef.id } });
    if (!venue) {
      venue = await venueRepo.save(
        venueRepo.create({
          id: vDef.id,
          organizerId: vDef.organizerId,
          name: vDef.name,
          location: vDef.location,
          layoutMongoId: vDef.layoutMongoId,
        }),
      );
    } else if (venue.layoutMongoId === "dev-layout-lahore-arena") {
      venue.layoutMongoId = vDef.layoutMongoId;
      venue = await venueRepo.save(venue);
    }
    venuesById.set(vDef.id, venue);
  }

  // Upsert Mongo layouts
  const mongoUri = process.env.MONGO_URI || loadEnv().MONGO_URI;
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
    const now = new Date();
    for (const vDef of venueDefs) {
      await mongoose.connection.collection("venue_layouts").updateOne(
        { _id: new mongoose.Types.ObjectId(vDef.layoutMongoId) },
        {
          $setOnInsert: {
            name: vDef.name,
            schemaVersion: 1,
            version: 1,
            previousLayoutId: null,
            dimensions: vDef.dimensions,
            sections: vDef.sections.map((s) => ({
              id: s.id,
              name: s.name,
              type: "grid",
              rows: s.rows,
              columns: s.columns,
              origin: s.origin,
              seatWidth: 24,
              gapX: 16,
              gapY: 16,
            })),
            seats: [],
            metadata: {
              stage: {
                x: 250,
                y: 24,
                width: 400,
                height: 52,
                label: vDef.stageLabel,
              },
            },
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    }
  } catch (mongoErr) {
    console.warn(
      "Skipping Mongo venue_layouts seed (MongoDB unavailable):",
      mongoErr instanceof Error ? mongoErr.message : String(mongoErr),
    );
  } finally {
    await mongoose.disconnect().catch(() => undefined);
  }

  // 5. Seed Events + TicketTiers + EventSeats
  const eventRepo = AppDataSource.getRepository(Event);
  const tierRepo = AppDataSource.getRepository(TicketTier);
  const seatRepo = AppDataSource.getRepository(EventSeat);

  const dayMs = 24 * 60 * 60 * 1000;
  const eventDefs =
    process.env.SEED_DEMO_EVENT === "false"
      ? []
      : [
          {
            id: EVENT_1_ID,
            venueId: VENUE_LAHORE_ID,
            organizerId: TENANT_1_ID,
            name: "Midnight Symphony Live (Demo Seed)",
            startTime: new Date(Date.now() + 7 * dayMs),
            status: "PUBLISHED",
            tiers: [
              {
                name: "VIP Floor",
                priceMinor: 15000,
                currency: "PKR",
                capacity: 36,
              },
              {
                name: "Standard",
                priceMinor: 7500,
                currency: "PKR",
                capacity: 36,
              },
            ],
          },
          {
            id: EVENT_2_ID,
            venueId: VENUE_KARACHI_ID,
            organizerId: TENANT_2_ID,
            name: "Coke Studio Unplugged Night",
            startTime: new Date(Date.now() + 14 * dayMs),
            status: "PUBLISHED",
            tiers: [
              {
                name: "Front Row VIP",
                priceMinor: 25000,
                currency: "PKR",
                capacity: 30,
              },
              {
                name: "General Admission",
                priceMinor: 9500,
                currency: "PKR",
                capacity: 84,
              },
            ],
          },
          {
            id: EVENT_3_ID,
            venueId: VENUE_LAHORE_ID,
            organizerId: TENANT_1_ID,
            name: "Lahore Comedy Festival 2026",
            startTime: new Date(Date.now() + 21 * dayMs),
            status: "PUBLISHED",
            tiers: [
              {
                name: "Gold Circle",
                priceMinor: 12000,
                currency: "PKR",
                capacity: 36,
              },
              {
                name: "Silver",
                priceMinor: 6000,
                currency: "PKR",
                capacity: 36,
              },
            ],
          },
          {
            id: EVENT_4_ID,
            venueId: VENUE_ISLAMABAD_ID,
            organizerId: TENANT_1_ID,
            name: "Tech & AI Summit Pakistan",
            startTime: new Date(Date.now() + 30 * dayMs),
            status: "PUBLISHED",
            tiers: [
              {
                name: "Executive Pass",
                priceMinor: 18000,
                currency: "PKR",
                capacity: 30,
              },
              {
                name: "Standard Pass",
                priceMinor: 8000,
                currency: "PKR",
                capacity: 20,
              },
            ],
          },
          {
            id: EVENT_5_ID,
            venueId: VENUE_ISLAMABAD_ID,
            organizerId: TENANT_1_ID,
            name: "Sufi Night Under the Stars",
            startTime: new Date(Date.now() + 45 * dayMs),
            status: "DRAFT",
            tiers: [
              { name: "VIP", priceMinor: 14000, currency: "PKR", capacity: 30 },
              {
                name: "Standard",
                priceMinor: 7000,
                currency: "PKR",
                capacity: 20,
              },
            ],
          },
          {
            id: EVENT_6_ID,
            venueId: VENUE_KARACHI_ID,
            organizerId: TENANT_2_ID,
            name: "Winter Rock Revival",
            startTime: new Date(Date.now() + 10 * dayMs),
            status: "CANCELLED",
            tiers: [
              {
                name: "Pit Pass",
                priceMinor: 16000,
                currency: "PKR",
                capacity: 30,
              },
              { name: "GA", priceMinor: 8500, currency: "PKR", capacity: 84 },
            ],
          },
        ];

  for (const evDef of eventDefs) {
    let ev = await eventRepo.findOne({ where: { id: evDef.id } });
    if (!ev) {
      ev = await eventRepo.save(
        eventRepo.create({
          id: evDef.id,
          venueId: evDef.venueId,
          organizerId: evDef.organizerId,
          name: evDef.name,
          startTime: evDef.startTime,
          status: evDef.status,
        }),
      );
    }

    const existingTiers = await tierRepo.count({ where: { eventId: ev.id } });
    if (existingTiers === 0) {
      await tierRepo.save(
        evDef.tiers.map((t) =>
          tierRepo.create({
            eventId: ev.id,
            name: t.name,
            priceMinor: t.priceMinor,
            currency: t.currency,
            capacity: t.capacity,
          }),
        ),
      );
    }

    const existingSeats = await seatRepo.count({ where: { eventId: ev.id } });
    if (existingSeats === 0) {
      const savedTiers = await tierRepo.find({
        where: { eventId: ev.id },
        order: { priceMinor: "DESC" },
      });
      const vipTierId = savedTiers[0]?.id ?? null;
      const gaTierId = savedTiers[1]?.id ?? vipTierId;
      const vDef = venueDefs.find((v) => v.id === evDef.venueId)!;
      const seatDefs = buildSeatDefs(vDef.sections);

      await seatRepo.save(
        seatDefs.map((s) =>
          seatRepo.create({
            eventId: ev.id,
            seatId: s.seatId,
            tierId: s.isVip ? vipTierId : gaTierId,
            x: s.x,
            y: s.y,
            status: SeatState.AVAILABLE,
          }),
        ),
      );
    }
  }

  // 6. Seed Orders, OrderItems, Tickets, ResaleListings, LedgerEntries & GateScans
  const orderRepo = AppDataSource.getRepository(Order);
  const orderItemRepo = AppDataSource.getRepository(OrderItem);
  const ticketRepo = AppDataSource.getRepository(Ticket);
  const resaleRepo = AppDataSource.getRepository(ResaleListing);
  const ledgerRepo = AppDataSource.getRepository(LedgerEntry);
  const gateScanRepo = AppDataSource.getRepository(GateScan);

  const existingOrdersCount = await orderRepo.count();
  if (existingOrdersCount === 0 && eventDefs.length > 0) {
    const createOrderWithTickets = async (params: {
      userId: string;
      eventId: string;
      seatIds: string[];
      paymentRef: string;
      checkedInSeatIds?: string[];
    }): Promise<Ticket[]> => {
      const seats = await seatRepo
        .createQueryBuilder("s")
        .where("s.eventId = :eventId", { eventId: params.eventId })
        .andWhere("s.seatId IN (:...seatIds)", { seatIds: params.seatIds })
        .getMany();

      const tiers = await tierRepo.find({ where: { eventId: params.eventId } });
      const tierMap = new Map(tiers.map((t) => [t.id, t]));

      let totalMinor = 0;
      for (const s of seats) {
        totalMinor +=
          (s.tierId ? tierMap.get(s.tierId)?.priceMinor : undefined) ?? 7500;
      }

      const order = await orderRepo.save(
        orderRepo.create({
          userId: params.userId,
          eventId: params.eventId,
          totalAmount: totalMinor / 100,
          currency: "PKR",
          status: "CONFIRMED",
          paymentGatewayRef: params.paymentRef,
        }),
      );

      const createdTickets: Ticket[] = [];
      for (const s of seats) {
        const faceValueMinor =
          (s.tierId ? tierMap.get(s.tierId)?.priceMinor : undefined) ?? 7500;

        await orderItemRepo.save(
          orderItemRepo.create({
            orderId: order.id,
            eventSeatId: s.id,
            price: faceValueMinor / 100,
          }),
        );

        s.status = SeatState.SOLD;
        await seatRepo.save(s);

        const isCheckedIn =
          params.checkedInSeatIds?.includes(s.seatId) ?? false;
        const ticket = await ticketRepo.save(
          ticketRepo.create({
            eventId: params.eventId,
            eventSeatId: s.id,
            orderId: order.id,
            ownerId: params.userId,
            status: isCheckedIn ? "CHECKED_IN" : "ISSUED",
            seedVersion: 1,
            faceValueMinor,
          }),
        );
        createdTickets.push(ticket);
      }
      return createdTickets;
    };

    // Demo Customer has 3 tickets across 2 events (1 checked-in, 2 issued)
    const c1Tickets = await createOrderWithTickets({
      userId: customer1.id,
      eventId: EVENT_1_ID,
      seatIds: ["FLOOR-A-A-1", "FLOOR-A-A-2"],
      paymentRef: "fake_seed_order_001",
      checkedInSeatIds: ["FLOOR-A-A-2"],
    });
    await createOrderWithTickets({
      userId: customer1.id,
      eventId: EVENT_2_ID,
      seatIds: ["VIP-BOX-A-1"],
      paymentRef: "fake_seed_order_002",
    });

    // Ali Raza orders & lists 1 ticket for resale
    const c2Tickets = await createOrderWithTickets({
      userId: customer2.id,
      eventId: EVENT_1_ID,
      seatIds: ["FLOOR-A-B-5", "FLOOR-A-B-6"],
      paymentRef: "fake_seed_order_003",
    });

    // Sara Khan orders & lists 1 ticket on Event 2 + 1 completed resale on Event 3
    const c3TicketsEv2 = await createOrderWithTickets({
      userId: customer3.id,
      eventId: EVENT_2_ID,
      seatIds: ["MAIN-STAND-A-3", "MAIN-STAND-A-4"],
      paymentRef: "fake_seed_order_004",
    });
    const c3TicketsEv3 = await createOrderWithTickets({
      userId: customer3.id,
      eventId: EVENT_3_ID,
      seatIds: ["FLOOR-A-D-4"],
      paymentRef: "fake_seed_order_005",
    });

    // Omar Farooq buys a few seats on Event 4
    await createOrderWithTickets({
      userId: customer5.id,
      eventId: EVENT_4_ID,
      seatIds: ["TIER-1-A-1", "TIER-1-A-2", "TIER-1-D-5"],
      paymentRef: "fake_seed_order_006",
    });

    // Active Resale Listings
    if (c2Tickets[0]) {
      await resaleRepo.save(
        resaleRepo.create({
          ticketId: c2Tickets[0].id,
          eventId: EVENT_1_ID,
          sellerId: customer2.id,
          askingPriceMinor: Math.round(c2Tickets[0].faceValueMinor * 1.08),
          status: "ACTIVE",
        }),
      );
    }
    if (c3TicketsEv2[0]) {
      await resaleRepo.save(
        resaleRepo.create({
          ticketId: c3TicketsEv2[0].id,
          eventId: EVENT_2_ID,
          sellerId: customer3.id,
          askingPriceMinor: Math.round(c3TicketsEv2[0].faceValueMinor * 1.05),
          status: "ACTIVE",
        }),
      );
    }

    // Completed Resale Listing + Ledger Entries
    if (c3TicketsEv3[0]) {
      const soldListing = await resaleRepo.save(
        resaleRepo.create({
          ticketId: c3TicketsEv3[0].id,
          eventId: EVENT_3_ID,
          sellerId: customer3.id,
          askingPriceMinor: 6500,
          status: "SOLD",
        }),
      );
      await ledgerRepo.save([
        ledgerRepo.create({
          listingId: soldListing.id,
          account: `seller:${customer3.id}`,
          amountMinor: 5850,
          kind: "SELLER_PAYOUT",
        }),
        ledgerRepo.create({
          listingId: soldListing.id,
          account: "platform:commission",
          amountMinor: 650,
          kind: "PLATFORM_FEE",
        }),
      ]);
      c3TicketsEv3[0].ownerId = customer5.id;
      await ticketRepo.save(c3TicketsEv3[0]);
    }

    // Gate Scans
    if (c1Tickets[1]) {
      await gateScanRepo.save([
        gateScanRepo.create({
          ticketId: c1Tickets[1].id,
          scannedTicketRef: c1Tickets[1].id,
          eventId: EVENT_1_ID,
          scannedBy: gate1.id,
          result: "VALID",
        }),
        gateScanRepo.create({
          ticketId: c1Tickets[1].id,
          scannedTicketRef: c1Tickets[1].id,
          eventId: EVENT_1_ID,
          scannedBy: gate1.id,
          result: "ALREADY_USED",
        }),
      ]);
    }
  }

  console.info("\n=== UrTicketBuddy Extensive Demo Seed Complete ===");
  if (process.env.NODE_ENV !== "production") {
    console.info(`Admin:       moeez@ticketbuddy.com      / ${adminPassword}`);
    console.info(
      `Organizer 1: organizer@ticketbuddy.com  / ${defaultPassword}`,
    );
    console.info(
      `Organizer 2: organizer2@ticketbuddy.com / ${defaultPassword}`,
    );
    console.info(
      `Gate 1:      gate@ticketbuddy.com       / ${defaultPassword}`,
    );
    console.info(
      `Gate 2:      gate2@ticketbuddy.com      / ${defaultPassword}`,
    );
    console.info(
      `Customer 1:  customer@ticketbuddy.com   / ${defaultPassword}`,
    );
    console.info(
      `Customer 2:  ali.raza@ticketbuddy.com   / ${defaultPassword}`,
    );
    console.info(
      `Customer 3:  sara.khan@ticketbuddy.com  / ${defaultPassword}`,
    );
    console.info(
      `Customer 4:  zainab.malik@ticketbuddy.com / ${defaultPassword}`,
    );
    console.info(
      `Customer 5:  omar.farooq@ticketbuddy.com / ${defaultPassword}`,
    );
    console.info(
      `Suspended:   suspended@ticketbuddy.com  / ${defaultPassword}`,
    );
  }
  console.info(`Venues: ${venueDefs.length} | Events: ${eventDefs.length}\n`);

  await AppDataSource.destroy();
}

seedDev().catch((err) => {
  console.error("Dev seed failed:", err);
  process.exit(1);
});
