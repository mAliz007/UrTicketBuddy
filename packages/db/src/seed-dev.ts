import * as crypto from "crypto";
import mongoose from "mongoose";
import { loadEnv } from "@urticketbuddy/config";
import { SeatState, UserRole } from "@urticketbuddy/contracts";
import {
  AppDataSource,
  Event,
  EventSeat,
  PlatformSetting,
  TicketTier,
  User,
  Venue,
} from "./index";

const DEV_TENANT_ID = "10000000-0000-4000-8000-000000000001";
const DEV_VENUE_ID = "20000000-0000-4000-8000-000000000001";
const DEV_LAYOUT_MONGO_ID = "676000000000000000000001";
const DEV_EVENT_1_ID = "30000000-0000-4000-8000-000000000001";
const DEV_EVENT_2_ID = "30000000-0000-4000-8000-000000000002";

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
    existing.isSuspended = false;
    return userRepo.save(existing);
  }

  const passwordHash = hashPassword(params.password);

  const created = userRepo.create({
    email: params.email,
    firstName: params.firstName,
    lastName: params.lastName,
    role: params.role,
    organizerTenantId: params.organizerTenantId ?? null,
    passwordHash,
    isSuspended: false,
  });
  return userRepo.save(created);
}

async function seedDev() {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "MoeezAdmin@2026!";
  const defaultPassword = process.env.SEED_DEV_PASSWORD || "TicketBuddy@2026!";

  // 1. Seed Users (Admin, Organizer, Gate Staff, Customer)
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
    organizerTenantId: DEV_TENANT_ID,
  });

  await upsertUser({
    email: "gate@ticketbuddy.com",
    firstName: "Turnstile",
    lastName: "Scanner",
    password: defaultPassword,
    role: UserRole.GATE_STAFF,
    organizerTenantId: DEV_TENANT_ID,
  });

  await upsertUser({
    email: "customer@ticketbuddy.com",
    firstName: "Demo",
    lastName: "Customer",
    password: defaultPassword,
    role: UserRole.CUSTOMER,
    organizerTenantId: null,
  });

  // 2. Seed Platform Commission Setting
  const settingsRepo = AppDataSource.getRepository(PlatformSetting);
  const existingCommission = await settingsRepo.findOne({
    where: { key: "commission_rate_percent" },
  });
  if (!existingCommission) {
    await settingsRepo.save(
      settingsRepo.create({ key: "commission_rate_percent", value: "10" }),
    );
  }

  // 3. Seed Dev Venue + Mongo VenueLayout
  const venueRepo = AppDataSource.getRepository(Venue);
  let venue = await venueRepo.findOne({ where: { id: DEV_VENUE_ID } });
  if (!venue) {
    venue = await venueRepo.save(
      venueRepo.create({
        id: DEV_VENUE_ID,
        organizerId: DEV_TENANT_ID,
        name: "Lahore Grand Arena",
        location: "Gulberg, Lahore",
        layoutMongoId: DEV_LAYOUT_MONGO_ID,
      }),
    );
  } else if (venue.layoutMongoId === "dev-layout-lahore-arena") {
    venue.layoutMongoId = DEV_LAYOUT_MONGO_ID;
    venue = await venueRepo.save(venue);
  }

  const targetLayoutId = venue.layoutMongoId;
  if (mongoose.Types.ObjectId.isValid(targetLayoutId)) {
    const mongoUri = process.env.MONGO_URI || loadEnv().MONGO_URI;
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
      const now = new Date();
      await mongoose.connection.collection("venue_layouts").updateOne(
        { _id: new mongoose.Types.ObjectId(targetLayoutId) },
        {
          $setOnInsert: {
            name: "Lahore Grand Arena",
            schemaVersion: 1,
            version: 1,
            previousLayoutId: null,
            dimensions: { width: 900, height: 600 },
            sections: [
              {
                id: "FLOOR-A",
                name: "Floor A",
                type: "grid",
                rows: 6,
                columns: 12,
                origin: { x: 100, y: 120 },
                seatWidth: 24,
                gapX: 16,
                gapY: 16,
              },
            ],
            seats: [],
            metadata: {
              stage: {
                x: 250,
                y: 24,
                width: 400,
                height: 52,
                label: "MAIN STAGE",
              },
            },
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    } catch (mongoErr) {
      console.warn(
        "Skipping Mongo venue_layouts seed (MongoDB unavailable):",
        mongoErr instanceof Error ? mongoErr.message : String(mongoErr),
      );
    } finally {
      await mongoose.disconnect().catch(() => undefined);
    }
  }

  // 4. Seed Published Events + Tiers + Seats
  const eventRepo = AppDataSource.getRepository(Event);
  const tierRepo = AppDataSource.getRepository(TicketTier);
  const seatRepo = AppDataSource.getRepository(EventSeat);

  const sampleEvents = [
    {
      id: DEV_EVENT_1_ID,
      name: "Midnight Symphony Live",
      startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
      tiers: [
        { name: "VIP Floor", priceMinor: 15000, currency: "PKR", capacity: 36 },
        { name: "Standard", priceMinor: 7500, currency: "PKR", capacity: 36 },
      ],
    },
    {
      id: DEV_EVENT_2_ID,
      name: "Champions T20 Night Clash",
      startTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
      tiers: [
        { name: "Pavilion", priceMinor: 12000, currency: "PKR", capacity: 36 },
        { name: "General", priceMinor: 5000, currency: "PKR", capacity: 36 },
      ],
    },
  ];

  for (const evDef of sampleEvents) {
    let ev = await eventRepo.findOne({ where: { id: evDef.id } });
    if (!ev) {
      ev = await eventRepo.save(
        eventRepo.create({
          id: evDef.id,
          venueId: venue.id,
          organizerId: DEV_TENANT_ID,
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
      const seats: EventSeat[] = [];
      const rows = ["A", "B", "C", "D", "E", "F"];
      for (let rowIdx = 0; rowIdx < rows.length; rowIdx += 1) {
        const row = rows[rowIdx];
        const isVip = row === "A" || row === "B" || row === "C";
        const tierId = isVip ? vipTierId : gaTierId;
        for (let num = 1; num <= 12; num += 1) {
          seats.push(
            seatRepo.create({
              eventId: ev.id,
              seatId: `FLOOR-A-${row}-${num}`,
              tierId,
              x: 100 + (num - 1) * 40,
              y: 120 + rowIdx * 40,
              status: SeatState.AVAILABLE,
            }),
          );
        }
      }
      await seatRepo.save(seats);
    }
  }

  console.info("\n=== UrTicketBuddy Demo Seed Complete ===");
  if (process.env.NODE_ENV !== "production") {
    console.info(`Admin:     moeez@ticketbuddy.com     / ${adminPassword}`);
    console.info(`Organizer: organizer@ticketbuddy.com / ${defaultPassword}`);
    console.info(`Gate:      gate@ticketbuddy.com      / ${defaultPassword}`);
    console.info(`Customer:  customer@ticketbuddy.com  / ${defaultPassword}`);
  } else {
    console.info(
      "Seeded one-time demo accounts (moeez@ticketbuddy.com, organizer@ticketbuddy.com, gate@ticketbuddy.com, customer@ticketbuddy.com).",
    );
  }
  console.info(
    `Venue:     ${venue.name} (${venue.id}) | Events: ${DEV_EVENT_1_ID}, ${DEV_EVENT_2_ID} (72 seats each)\n`,
  );

  await AppDataSource.destroy();
}

seedDev().catch((err) => {
  console.error("Dev seed failed:", err);
  process.exit(1);
});
