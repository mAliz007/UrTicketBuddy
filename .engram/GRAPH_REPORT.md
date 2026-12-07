# Graph Report - . (2026-12-07)

## Corpus Check

- 347 files · ~139,735 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary

- 1307 nodes · 2034 edges · 108 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output
- Edge kinds: contains: 641 · references: 483 · method: 298 · imports_from: 210 · imports: 183 · calls: 155 · implements: 32 · re_exports: 28 · inherits: 4

## Input Scope

- Requested: all
- Resolved: all (source: configured-default)
- Included files: 347 · Candidates: recursive
- Excluded: 0 untracked · 0 ignored · 9 sensitive · 0 missing committed

## Graph Freshness

- Built from Git commit: `2c81960`
- Compare this hash to `git rev-parse HEAD` before trusting freshness-sensitive graph output.

## God Nodes (most connected - your core abstractions)

1. `AuthService` - 18 edges
2. `EventsService` - 16 edges
3. `RedisScriptsWrapper` - 16 edges
4. `AdminController` - 14 edges
5. `AuthController` - 14 edges
6. `SeatUpdatesGateway` - 14 edges
7. `ExpiryService` - 14 edges
8. `OtelNestLogger` - 12 edges
9. `AdminService` - 12 edges
10. `SearchCircuitBreaker` - 12 edges

## Surprising Connections (you probably didn't know these)

- `AdminController` --references--> `Roles` [EXTRACTED]
  apps/api/src/modules/admin/admin.controller.ts → _Bridges community 2 → community 7_
- `AdminModule` --references--> `Module` [EXTRACTED]
  apps/api/src/modules/admin/admin.module.ts → _Bridges community 60 → community 30_
- `AdminService` --references--> `Injectable` [EXTRACTED]
  apps/api/src/modules/admin/admin.service.ts → _Bridges community 29 → community 19_
- `AuditService` --references--> `Injectable` [EXTRACTED]
  apps/api/src/modules/admin/audit.service.ts → _Bridges community 55 → community 19_
- `PlatformSettingsService` --references--> `Injectable` [EXTRACTED]
  apps/api/src/modules/admin/platform-settings.service.ts → _Bridges community 42 → community 19_

## Communities

### Community 0 - "Community 0"

Cohesion: 0.05
Nodes (35): customerUser, LocationState, fetchPublicEvents(), PublicEventItem, PublicEventsFilters, RawBackendEvent, activeConfig, api (+27 more)

### Community 1 - "Community 1"

Cohesion: 0.07
Nodes (35): Header(), HeaderProps, QRVisualizer(), QRVisualizerProps, RequestEditor(), RequestEditorProps, ResponseViewer(), ResponseViewerProps (+27 more)

### Community 2 - "Community 2"

Cohesion: 0.06
Nodes (17): AdminController, AnalyticsController, OrganizerController, AuthenticatedCustomer, CheckoutController, EventSeatsHoldController, Controller, EventsController (+9 more)

### Community 3 - "Community 3"

Cohesion: 0.05
Nodes (38): AuthResponse, AuthResponseSchema, AuthUser, AuthUserSchema, CreateGateStaffRequest, CreateGateStaffRequestSchema, JwtClaims, JwtClaimsSchema (+30 more)

### Community 4 - "Community 4"

Cohesion: 0.10
Nodes (20): ConsoleLogger, isSensitiveKey(), OtelNestLogger, OtelNestLoggerOptions, redactTelemetryData(), sanitizeLogString(), SENSITIVE_FIELD_NAMES, serializeLogPart() (+12 more)

### Community 5 - "Community 5"

Cohesion: 0.07
Nodes (12): EventSeatCatalogPort, EventsService, ChargeResult, MockPaymentService, PaymentProvider, DefaultPlatformSettingsProvider, PlatformSettingsPort, EventSeatCatalogPort (+4 more)

### Community 6 - "Community 6"

Cohesion: 0.17
Nodes (23): Column, CreateDateColumn, AuditLog, Event, EventSeat, GateScan, LedgerEntry, Order (+15 more)

### Community 7 - "Community 7"

Cohesion: 0.23
Nodes (10): Body, CurrentUser, Delete, Headers, HttpCode, Param, Patch, Post (+2 more)

### Community 8 - "Community 8"

Cohesion: 0.06
Nodes (31): EventSearchGeoPoint, EventSearchGeoPointSchema, HoldExpiryJob, HoldExpiryJobSchema, OrderNotificationJob, OrderNotificationJobSchema, SEARCH_INDEX_QUEUE, SearchIndexJob (+23 more)

### Community 9 - "Community 9"

Cohesion: 0.11
Nodes (24): cn(), Badge(), BadgeProps, BadgeVariant, VARIANT_CLASSES, Input, InputProps, Modal() (+16 more)

### Community 10 - "Community 10"

Cohesion: 0.07
Nodes (22): ConfirmSoldParams, ConfirmSoldResult, ExtendHoldParams, ExtendHoldResult, HoldSeatsParams, HoldSeatsResult, ioredis, LUA_DIR (+14 more)

### Community 11 - "Community 11"

Cohesion: 0.15
Nodes (6): AuthController, Get, Public, Query, Res, SearchController

### Community 12 - "Community 12"

Cohesion: 0.12
Nodes (12): ConnectedSocket, JoinEventPayload, OnGatewayInit, OnModuleDestroy, OnModuleInit, SeatUpdatesBroadcastPayload, SeatUpdatesGateway, EventsGateway (+4 more)

### Community 13 - "Community 13"

Cohesion: 0.11
Nodes (14): ProtectedRoute(), AdminLayout(), CustomerLayout(), GateLayout(), OrganizerLayout(), ShellPlaceholderPageProps, adminRoutes, ShellPlaceholderPage (+6 more)

### Community 14 - "Community 14"

Cohesion: 0.19
Nodes (18): checkForeignKeyIndexes(), checkMongooseSchemaIndexes(), checkPrimaryKeys(), checkSynchronizeFlag(), DbCheckReport, runDbChecks(), scanAndCheckMongooseIndexes(), checkFinancialLedgerIntegrity() (+10 more)

### Community 15 - "Community 15"

Cohesion: 0.11
Nodes (6): CircuitBreakerOptions, CircuitState, SearchCircuitBreaker, SearchEventsOutcome, SearchService, SearchSuggestOutcome

### Community 16 - "Community 16"

Cohesion: 0.09
Nodes (20): ArcSectionConfig, ArcSectionConfigSchema, EventsQuery, EventsQuerySchema, GridSectionConfig, GridSectionConfigSchema, Point, PointSchema (+12 more)

### Community 17 - "Community 17"

Cohesion: 0.10
Nodes (13): PublicLayout(), AboutPage, EventsPage, FaqPage, HomePage, LoginPage, OAuthCallbackPage, PartnerLandingPage (+5 more)

### Community 18 - "Community 18"

Cohesion: 0.12
Nodes (13): Button, ButtonProps, ButtonSize, ButtonVariant, SIZE_CLASSES, VARIANT_CLASSES, ErrorBoundary, ErrorBoundaryProps (+5 more)

### Community 19 - "Community 19"

Cohesion: 0.11
Nodes (7): AuditLogInterceptor, NestInterceptor, AnalyticsRequester, AnalyticsService, Injectable, OrdersService, GoogleStrategy

### Community 20 - "Community 20"

Cohesion: 0.15
Nodes (7): usePublicEvents(), formatLocalDateTime(), formatMoney(), HeroShowcase(), HeroStageCanvas, HeroStageCanvasProps, HeroStaticFallback()

### Community 21 - "Community 21"

Cohesion: 0.29
Nodes (1): AuthService

### Community 22 - "Community 22"

Cohesion: 0.20
Nodes (12): base64UrlEncode(), clearStaleRedisEventState(), generate1000VirtualUsers(), generate5000SeatDefinitions(), LoadTestSeedManifest, LoadTestUserEntry, runLoadTestSeed(), signLoadTestJwt() (+4 more)

### Community 23 - "Community 23"

Cohesion: 0.13
Nodes (10): MigrationInterface, Utb2InitExtensions1794836828550, MigrationInterface, UTB23F4F6TiersVenueOwnerAuditRole1795336850000, CONFIRM_SOLD_LUA, EXPIRE_DUE_LUA, EXTEND_HOLD_LUA, HOLD_SEATS_LUA (+2 more)

### Community 24 - "Community 24"

Cohesion: 0.17
Nodes (8): ForbiddenPage(), ForbiddenPageProps, ProtectedRouteProps, AuthContext, AuthProvider(), AuthProviderProps, useAuth(), UseAuthResult

### Community 25 - "Community 25"

Cohesion: 0.17
Nodes (5): Cron, ExpiryMetrics, ExpiryService, OnModuleDestroy, SeatExpiryPubSubPayload

### Community 26 - "Community 26"

Cohesion: 0.13
Nodes (14): AdminReasonDto, AdminReasonSchema, AuditLogDto, AuditLogQuery, AuditLogQuerySchema, CommissionSettingsResponse, FlagOrderResponse, PaginatedAuditLogs (+6 more)

### Community 27 - "Community 27"

Cohesion: 0.19
Nodes (7): GenerateArcParams, GenerateGridParams, GenerateTableClusterParams, TableClusterGroup, TableClusterTransform, buildSeatId(), rowToLabel()

### Community 28 - "Community 28"

Cohesion: 0.14
Nodes (5): createSeatLockClient(), getCounts(), getSnapshot(), RedisScriptsWrapper, registerRedisScripts()

### Community 29 - "Community 29"

Cohesion: 0.23
Nodes (2): AdminActor, AdminService

### Community 30 - "Community 30"

Cohesion: 0.15
Nodes (7): AnalyticsModule, AuthModule, EventsModule, ExpiryModule, GateModule, Module, VenuesModule

### Community 31 - "Community 31"

Cohesion: 0.28
Nodes (2): Inject, Optional

### Community 32 - "Community 32"

Cohesion: 0.18
Nodes (4): MediaController, Put, Req, UsersController

### Community 33 - "Community 33"

Cohesion: 0.25
Nodes (4): OnModuleDestroy, OnModuleInit, SEARCH_INDEX_JOB_OPTIONS, SearchIndexProcessor

### Community 34 - "Community 34"

Cohesion: 0.20
Nodes (9): checkoutLatencyMs, funnelConflicts, funnelHoldsWon, funnelOrdersCompleted, funnelServerErrors, options, seedData, TOTAL_VUS (+1 more)

### Community 35 - "Community 35"

Cohesion: 0.20
Nodes (8): holdsConflicted, holdsSucceeded, options, seedData, serverErrors, TOTAL_VUS, users, validSeatHoldRate

### Community 36 - "Community 36"

Cohesion: 0.31
Nodes (7): computeNextIndexName(), getExistingAliasIndices(), getMatchingVersionedIndices(), main(), reindexEvents(), ReindexOptions, ReindexResult

### Community 37 - "Community 37"

Cohesion: 0.20
Nodes (8): CreateResaleListingDto, CreateResaleListingSchema, LedgerEntryKind, PurchaseResaleListingDto, PurchaseResaleListingSchema, ResaleListingStatus, UpdateResaleListingDto, UpdateResaleListingSchema

### Community 38 - "Community 38"

Cohesion: 0.27
Nodes (1): TicketsService

### Community 39 - "Community 39"

Cohesion: 0.33
Nodes (1): MediaService

### Community 40 - "Community 40"

Cohesion: 0.25
Nodes (3): HoldExpiryProcessor, OnModuleDestroy, OnModuleInit

### Community 41 - "Community 41"

Cohesion: 0.22
Nodes (8): EventSeatsHoldBody, EventSeatsHoldBodySchema, HoldRequest, HoldRequestSchema, HoldResponse, HoldResponseSchema, ReleaseSeatsRequest, ReleaseSeatsRequestSchema

### Community 42 - "Community 42"

Cohesion: 0.32
Nodes (2): PlatformSettingsPort, PlatformSettingsService

### Community 43 - "Community 43"

Cohesion: 0.36
Nodes (6): isSensitiveField(), LogRedactionInterceptor, NestInterceptor, redactSensitiveData(), sanitizeUrl(), SENSITIVE_KEYS

### Community 44 - "Community 44"

Cohesion: 0.25
Nodes (7): holdsConflicted, holdsWon, options, seedData, serverErrors, TOTAL_VUS, users

### Community 45 - "Community 45"

Cohesion: 0.25
Nodes (7): options, seedData, TOTAL_VUS, users, wsBroadcastLatencyMs, wsBroadcastsReceived, wsConnectionsEstablished

### Community 46 - "Community 46"

Cohesion: 0.25
Nodes (7): ALLOWED_MEDIA_MIME_TYPES, AllowedMediaMimeType, GenerateUploadUrlRequest, GenerateUploadUrlRequestSchema, GenerateUploadUrlResponse, GenerateUploadUrlResponseSchema, MediaPurpose

### Community 47 - "Community 47"

Cohesion: 0.25
Nodes (7): CheckoutRequest, CheckoutRequestSchema, OrderItemDto, OrderItemDtoSchema, OrderResponse, OrderResponseSchema, OrderStatus

### Community 48 - "Community 48"

Cohesion: 0.39
Nodes (6): InternalSeatNode, InternalVenueLayout, InvalidLayoutError, parseLayout(), serializeLayout(), validateSectionConstraints()

### Community 49 - "Community 49"

Cohesion: 0.43
Nodes (2): BloomService, OnApplicationBootstrap

### Community 50 - "Community 50"

Cohesion: 0.29
Nodes (2): CheckoutService, SeatUpdatePubSubPayload

### Community 51 - "Community 51"

Cohesion: 0.29
Nodes (4): GeneratedSeat, GridSectionConfig, Point, RadialSectionConfig

### Community 52 - "Community 52"

Cohesion: 0.33
Nodes (3): EventEmitter, MockRedisSubscriber, SharedPubSubBus

### Community 53 - "Community 53"

Cohesion: 0.43
Nodes (5): convexHull(), crossProduct(), SectionAggregate, sectionAggregates(), BoundingBox

### Community 54 - "Community 54"

Cohesion: 0.43
Nodes (1): VenuesService

### Community 55 - "Community 55"

Cohesion: 0.33
Nodes (2): AuditService, RecordAuditLogParams

### Community 56 - "Community 56"

Cohesion: 0.40
Nodes (1): GateService

### Community 57 - "Community 57"

Cohesion: 0.33
Nodes (1): ResaleService

### Community 58 - "Community 58"

Cohesion: 0.33
Nodes (2): OnModuleDestroy, SearchModule

### Community 59 - "Community 59"

Cohesion: 0.33
Nodes (3): Env, envSchema, optionalNonEmptyString

### Community 60 - "Community 60"

Cohesion: 0.40
Nodes (3): AdminModule, BloomModule, Global

### Community 61 - "Community 61"

Cohesion: 0.40
Nodes (3): Catch, ExceptionFilter, GlobalHttpExceptionFilter

### Community 62 - "Community 62"

Cohesion: 0.40
Nodes (2): CheckoutModule, OnModuleDestroy

### Community 63 - "Community 63"

Cohesion: 0.40
Nodes (2): DatabaseModule, OnModuleDestroy

### Community 64 - "Community 64"

Cohesion: 0.40
Nodes (1): JwtAuthGuard

### Community 65 - "Community 65"

Cohesion: 0.50
Nodes (2): CanActivate, OwnershipGuard

### Community 66 - "Community 66"

Cohesion: 0.40
Nodes (2): CanActivate, RolesGuard

### Community 67 - "Community 67"

Cohesion: 0.50
Nodes (1): HealthService

### Community 68 - "Community 68"

Cohesion: 0.40
Nodes (2): OnModuleDestroy, WorkerInfraModule

### Community 69 - "Community 69"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb9InitVenuesEvents1794836850000

### Community 70 - "Community 70"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb3InitUsers1794837000000

### Community 71 - "Community 71"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb10InitOrders1794936850000

### Community 72 - "Community 72"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb14InitTicketsGateScans1795036850000

### Community 73 - "Community 73"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb15InitResaleLedger1795136850000

### Community 74 - "Community 74"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb16InitAdminAudit1795136850000

### Community 75 - "Community 75"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb17AddTicketUniqueSeatIdx1795236850000

### Community 76 - "Community 76"

Cohesion: 0.40
Nodes (4): Document, VenueLayoutDocument, VenueLayoutModel, VenueLayoutSchema

### Community 77 - "Community 77"

Cohesion: 0.40
Nodes (4): EntryVelocityBucket, HoldStats, OrganizerAnalyticsResponse, ResaleStats

### Community 78 - "Community 78"

Cohesion: 0.40
Nodes (2): JwtPayload, JwtStrategy

### Community 79 - "Community 79"

Cohesion: 0.40
Nodes (3): RedisThrottlerStorageService, ThrottlerStorage, ThrottlerStorageRecord

### Community 80 - "Community 80"

Cohesion: 0.50
Nodes (2): FAQ_ITEMS, FaqItem

### Community 81 - "Community 81"

Cohesion: 0.50
Nodes (2): EVENTS_INDEX_MAPPINGS, EVENTS_INDEX_SETTINGS

### Community 82 - "Community 82"

Cohesion: 0.50
Nodes (2): EVENTS_INDEX_MAPPINGS, EVENTS_INDEX_SETTINGS

### Community 83 - "Community 83"

Cohesion: 0.50
Nodes (3): ErrorCode, ErrorEnvelope, ErrorEnvelopeSchema

### Community 84 - "Community 84"

Cohesion: 0.50
Nodes (1): TicketsController

### Community 86 - "Community 86"

Cohesion: 0.67
Nodes (2): CreateEventDto, EventActor

### Community 87 - "Community 87"

Cohesion: 0.67
Nodes (2): CreateVenueDto, VenueActor

### Community 89 - "Community 89"

Cohesion: 1.00
Nodes (1): config

### Community 90 - "Community 90"

Cohesion: 1.00
Nodes (1): config

### Community 91 - "Community 91"

Cohesion: 1.00
Nodes (1): config

### Community 92 - "Community 92"

Cohesion: 1.00
Nodes (1): config

### Community 93 - "Community 93"

Cohesion: 1.00
Nodes (1): CurrentUser

### Community 96 - "Community 96"

Cohesion: 1.00
Nodes (1): CheckoutDto

### Community 97 - "Community 97"

Cohesion: 1.00
Nodes (1): GenerateUploadUrlDto

### Community 98 - "Community 98"

Cohesion: 1.00
Nodes (1): LoginDto

### Community 99 - "Community 99"

Cohesion: 1.00
Nodes (1): RegisterDto

### Community 100 - "Community 100"

Cohesion: 1.00
Nodes (1): ScanTicketDto

### Community 101 - "Community 101"

Cohesion: 1.00
Nodes (1): GatewayModule

### Community 102 - "Community 102"

Cohesion: 1.00
Nodes (1): HealthModule

### Community 103 - "Community 103"

Cohesion: 1.00
Nodes (1): MediaModule

### Community 104 - "Community 104"

Cohesion: 1.00
Nodes (1): OrdersModule

### Community 105 - "Community 105"

Cohesion: 1.00
Nodes (1): config

### Community 106 - "Community 106"

Cohesion: 1.00
Nodes (1): config

### Community 107 - "Community 107"

Cohesion: 1.00
Nodes (1): ResaleModule

### Community 109 - "Community 109"

Cohesion: 1.00
Nodes (1): AppModule

### Community 110 - "Community 110"

Cohesion: 1.00
Nodes (1): TicketsModule

### Community 111 - "Community 111"

Cohesion: 1.00
Nodes (1): config

### Community 112 - "Community 112"

Cohesion: 1.00
Nodes (1): config

## Knowledge Gaps

- **325 isolated node(s):** `config`, `SENSITIVE_KEYS`, `SENSITIVE_FIELD_NAMES`, `OtelNestLoggerOptions`, `AdminActor` (+320 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 21`** (1 nodes): `AuthService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 29`** (2 nodes): `AdminActor`, `AdminService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 31`** (2 nodes): `Inject`, `Optional`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 38`** (1 nodes): `TicketsService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 39`** (1 nodes): `MediaService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 42`** (2 nodes): `PlatformSettingsPort`, `PlatformSettingsService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 49`** (2 nodes): `BloomService`, `OnApplicationBootstrap`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 50`** (2 nodes): `CheckoutService`, `SeatUpdatePubSubPayload`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 54`** (1 nodes): `VenuesService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 55`** (2 nodes): `AuditService`, `RecordAuditLogParams`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 56`** (1 nodes): `GateService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 57`** (1 nodes): `ResaleService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 58`** (2 nodes): `OnModuleDestroy`, `SearchModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 62`** (2 nodes): `CheckoutModule`, `OnModuleDestroy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 63`** (2 nodes): `DatabaseModule`, `OnModuleDestroy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 64`** (1 nodes): `JwtAuthGuard`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 65`** (2 nodes): `CanActivate`, `OwnershipGuard`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 66`** (2 nodes): `CanActivate`, `RolesGuard`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 67`** (1 nodes): `HealthService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 68`** (2 nodes): `OnModuleDestroy`, `WorkerInfraModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 69`** (2 nodes): `MigrationInterface`, `Utb9InitVenuesEvents1794836850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 70`** (2 nodes): `MigrationInterface`, `Utb3InitUsers1794837000000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 71`** (2 nodes): `MigrationInterface`, `Utb10InitOrders1794936850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 72`** (2 nodes): `MigrationInterface`, `Utb14InitTicketsGateScans1795036850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 73`** (2 nodes): `MigrationInterface`, `Utb15InitResaleLedger1795136850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 74`** (2 nodes): `MigrationInterface`, `Utb16InitAdminAudit1795136850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 75`** (2 nodes): `MigrationInterface`, `Utb17AddTicketUniqueSeatIdx1795236850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 78`** (2 nodes): `JwtPayload`, `JwtStrategy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 80`** (2 nodes): `FAQ_ITEMS`, `FaqItem`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 81`** (2 nodes): `EVENTS_INDEX_MAPPINGS`, `EVENTS_INDEX_SETTINGS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 82`** (2 nodes): `EVENTS_INDEX_MAPPINGS`, `EVENTS_INDEX_SETTINGS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 84`** (1 nodes): `TicketsController`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 86`** (2 nodes): `CreateEventDto`, `EventActor`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 87`** (2 nodes): `CreateVenueDto`, `VenueActor`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 89`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 90`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 91`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 92`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 93`** (1 nodes): `CurrentUser`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 96`** (1 nodes): `CheckoutDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 97`** (1 nodes): `GenerateUploadUrlDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 98`** (1 nodes): `LoginDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 99`** (1 nodes): `RegisterDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 100`** (1 nodes): `ScanTicketDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 101`** (1 nodes): `GatewayModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 102`** (1 nodes): `HealthModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 103`** (1 nodes): `MediaModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 104`** (1 nodes): `OrdersModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 105`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 106`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 107`** (1 nodes): `ResaleModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 109`** (1 nodes): `AppModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 110`** (1 nodes): `TicketsModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 111`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 112`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `SearchService` connect `Community 15` to `Community 19`, `Community 31`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `AuthService` connect `Community 21` to `Community 31`, `Community 19`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `config`, `SENSITIVE_KEYS`, `SENSITIVE_FIELD_NAMES` to the rest of the system?**
  _325 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.054274084124830396 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07256894049346879 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05858585858585859 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.05110336817653891 - nodes in this community are weakly interconnected._
