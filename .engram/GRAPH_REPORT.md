# Graph Report - . (2026-12-18)

## Corpus Check

- 408 files · ~223,971 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary

- 1594 nodes · 2776 edges · 137 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output
- Edge kinds: contains: 832 · references: 535 · imports_from: 404 · imports: 384 · method: 341 · calls: 198 · re_exports: 42 · implements: 34 · inherits: 6

## Input Scope

- Requested: all
- Resolved: all (source: configured-default)
- Included files: 408 · Candidates: recursive
- Excluded: 0 untracked · 0 ignored · 9 sensitive · 0 missing committed

## Graph Freshness

- Built from Git commit: `ce24b4b`
- Compare this hash to `git rev-parse HEAD` before trusting freshness-sensitive graph output.

## God Nodes (most connected - your core abstractions)

1. `API_ENDPOINTS` - 35 edges
2. `EventsService` - 28 edges
3. `AuthService` - 22 edges
4. `api` - 21 edges
5. `env` - 20 edges
6. `AdminController` - 18 edges
7. `AdminService` - 18 edges
8. `cn()` - 18 edges
9. `queryKeys` - 16 edges
10. `RedisScriptsWrapper` - 16 edges

## Surprising Connections (you probably didn't know these)

- `AdminController` --references--> `Controller` [EXTRACTED]
  apps/api/src/modules/admin/admin.controller.ts → _Bridges community 12 → community 1_
- `AdminController` --references--> `Roles` [EXTRACTED]
  apps/api/src/modules/admin/admin.controller.ts → _Bridges community 12 → community 36_
- `AdminModule` --references--> `Module` [EXTRACTED]
  apps/api/src/modules/admin/admin.module.ts → _Bridges community 76 → community 39_
- `AdminService` --references--> `Injectable` [EXTRACTED]
  apps/api/src/modules/admin/admin.service.ts → _Bridges community 22 → community 23_
- `AuditLogInterceptor` --references--> `Injectable` [EXTRACTED]
  apps/api/src/modules/admin/audit-log.interceptor.ts → _Bridges community 63 → community 23_

## Communities

### Community 0 - "Community 0"

Cohesion: 0.07
Nodes (37): adminUser, customerUser, Header(), HeaderProps, QRVisualizer(), QRVisualizerProps, RequestEditor(), RequestEditorProps (+29 more)

### Community 1 - "Community 1"

Cohesion: 0.05
Nodes (15): AnalyticsController, AuthenticatedCustomer, CheckoutController, EventSeatsHoldController, Controller, GateController, Headers, HealthController (+7 more)

### Community 2 - "Community 2"

Cohesion: 0.08
Nodes (33): BuilderDocument, BuilderHistory, BuilderStage, BuilderTier, buildVenueLayoutFromDocument(), commitBuilderChange(), createBuilderHistory(), createDefaultArcSection() (+25 more)

### Community 3 - "Community 3"

Cohesion: 0.09
Nodes (20): ConsoleLogger, isSensitiveKey(), OtelNestLogger, OtelNestLoggerOptions, redactTelemetryData(), sanitizeLogString(), SENSITIVE_FIELD_NAMES, serializeLogPart() (+12 more)

### Community 4 - "Community 4"

Cohesion: 0.05
Nodes (38): AuthResponse, AuthResponseSchema, AuthUser, AuthUserSchema, CreateGateStaffRequest, CreateGateStaffRequestSchema, JwtClaims, JwtClaimsSchema (+30 more)

### Community 5 - "Community 5"

Cohesion: 0.06
Nodes (14): PlatformSettingsPort, PlatformSettingsService, StoredEventMetadata, ChargeResult, MockPaymentService, PaymentProvider, DefaultPlatformSettingsProvider, PlatformSettingsPort (+6 more)

### Community 6 - "Community 6"

Cohesion: 0.17
Nodes (24): Column, CreateDateColumn, AuditLog, Event, EventSeat, GateScan, LedgerEntry, Order (+16 more)

### Community 7 - "Community 7"

Cohesion: 0.14
Nodes (10): AccountPage(), UserProfile, OrganizerAnalyticsPage(), AuthProvider(), API_ENDPOINTS, env, queryClient, server (+2 more)

### Community 8 - "Community 8"

Cohesion: 0.09
Nodes (19): GoogleIcon(), LocationState, LocationState, activeConfig, ApiClientConfig, ApiError, apiRequest(), ApiRequestOptions (+11 more)

### Community 9 - "Community 9"

Cohesion: 0.06
Nodes (31): EventSearchGeoPoint, EventSearchGeoPointSchema, HoldExpiryJob, HoldExpiryJobSchema, OrderNotificationJob, OrderNotificationJobSchema, SEARCH_INDEX_QUEUE, SearchIndexJob (+23 more)

### Community 10 - "Community 10"

Cohesion: 0.07
Nodes (22): ConfirmSoldParams, ConfirmSoldResult, ExtendHoldParams, ExtendHoldResult, HoldSeatsParams, HoldSeatsResult, ioredis, LUA_DIR (+14 more)

### Community 11 - "Community 11"

Cohesion: 0.22
Nodes (8): Body, CurrentUser, Delete, Param, Patch, Put, Req, Throttle

### Community 12 - "Community 12"

Cohesion: 0.17
Nodes (5): AdminController, Get, HttpCode, Public, Query

### Community 13 - "Community 13"

Cohesion: 0.12
Nodes (12): ConnectedSocket, JoinEventPayload, OnGatewayInit, OnModuleDestroy, OnModuleInit, SeatUpdatesBroadcastPayload, SeatUpdatesGateway, EventsGateway (+4 more)

### Community 14 - "Community 14"

Cohesion: 0.17
Nodes (3): EventSeatCatalogPort, EventsService, OnModuleInit

### Community 15 - "Community 15"

Cohesion: 0.11
Nodes (6): CircuitBreakerOptions, CircuitState, SearchCircuitBreaker, SearchEventsOutcome, SearchService, SearchSuggestOutcome

### Community 16 - "Community 16"

Cohesion: 0.12
Nodes (15): AdminDashboardPage(), ConfirmAction, formatLocalDateTime(), formatMoney(), minorToMajorInput(), parseMajorToMinor(), ALLOWED_BANNER_TYPES, EventsListResponse (+7 more)

### Community 17 - "Community 17"

Cohesion: 0.12
Nodes (18): ORGANIZER_NAV, OrganizerLayout(), api, ApplicationStatus, ONBOARDING_STEPS, OrganizerApplicationState, OrganizerOnboardingPage(), STUDIO_MODULES (+10 more)

### Community 18 - "Community 18"

Cohesion: 0.19
Nodes (18): checkForeignKeyIndexes(), checkMongooseSchemaIndexes(), checkPrimaryKeys(), checkSynchronizeFlag(), DbCheckReport, runDbChecks(), scanAndCheckMongooseIndexes(), checkFinancialLedgerIntegrity() (+10 more)

### Community 19 - "Community 19"

Cohesion: 0.13
Nodes (17): CheckoutPage(), createIdempotencyKey(), PAYMENT_PROVIDERS, EventDetailResponse, IncomingSeatSocketPayload, SeatMapCanvas, SOCKET_EVENTS, useSocket() (+9 more)

### Community 20 - "Community 20"

Cohesion: 0.09
Nodes (20): ArcSectionConfig, ArcSectionConfigSchema, EventsQuery, EventsQuerySchema, GridSectionConfig, GridSectionConfigSchema, Point, PointSchema (+12 more)

### Community 21 - "Community 21"

Cohesion: 0.21
Nodes (1): AuthService

### Community 22 - "Community 22"

Cohesion: 0.16
Nodes (2): AdminActor, AdminService

### Community 23 - "Community 23"

Cohesion: 0.11
Nodes (7): AnalyticsRequester, AnalyticsService, JwtAuthGuard, CanActivate, RolesGuard, Injectable, GoogleStrategy

### Community 24 - "Community 24"

Cohesion: 0.18
Nodes (14): Input, InputProps, Logo(), LogoMark(), Table(), TableColumn, TableProps, ToastContext (+6 more)

### Community 25 - "Community 25"

Cohesion: 0.20
Nodes (4): AuthController, EventsController, Post, Res

### Community 26 - "Community 26"

Cohesion: 0.20
Nodes (12): base64UrlEncode(), clearStaleRedisEventState(), generate1000VirtualUsers(), generate5000SeatDefinitions(), LoadTestSeedManifest, LoadTestUserEntry, runLoadTestSeed(), signLoadTestJwt() (+4 more)

### Community 27 - "Community 27"

Cohesion: 0.13
Nodes (10): MigrationInterface, Utb2InitExtensions1794836828550, MigrationInterface, UTB23F4F6TiersVenueOwnerAuditRole1795336850000, CONFIRM_SOLD_LUA, EXPIRE_DUE_LUA, EXTEND_HOLD_LUA, HOLD_SEATS_LUA (+2 more)

### Community 28 - "Community 28"

Cohesion: 0.13
Nodes (15): CheckoutRequest, CheckoutRequestSchema, OrderItemDto, OrderItemDtoSchema, OrderResponse, OrderResponseSchema, OrderStatus, CreateOrganizerApplicationRequest (+7 more)

### Community 29 - "Community 29"

Cohesion: 0.17
Nodes (5): Cron, ExpiryMetrics, ExpiryService, OnModuleDestroy, SeatExpiryPubSubPayload

### Community 30 - "Community 30"

Cohesion: 0.14
Nodes (8): HeroShowcase(), HeroStageCanvas, HeroStageCanvasProps, HeroStaticFallback(), MINI_SEATS, MiniSeat, MARQUEE_ITEMS, useFeaturedEvents()

### Community 31 - "Community 31"

Cohesion: 0.18
Nodes (12): buildSearchEventsQueryString(), fetchSearchEvents(), SearchEventsFilters, useDebouncedValue(), useSearchEvents(), useSearchSuggestions(), SearchBar(), SearchBarProps (+4 more)

### Community 32 - "Community 32"

Cohesion: 0.13
Nodes (14): AdminReasonDto, AdminReasonSchema, AuditLogDto, AuditLogQuery, AuditLogQuerySchema, CommissionSettingsResponse, FlagOrderResponse, PaginatedAuditLogs (+6 more)

### Community 33 - "Community 33"

Cohesion: 0.19
Nodes (7): GenerateArcParams, GenerateGridParams, GenerateTableClusterParams, TableClusterGroup, TableClusterTransform, buildSeatId(), rowToLabel()

### Community 34 - "Community 34"

Cohesion: 0.13
Nodes (14): AboutPage, EventDetailPage, EventsPage, FaqPage, HomePage, LoginPage, OAuthCallbackPage, PartnerLandingPage (+6 more)

### Community 35 - "Community 35"

Cohesion: 0.14
Nodes (5): createSeatLockClient(), getCounts(), getSnapshot(), RedisScriptsWrapper, registerRedisScripts()

### Community 36 - "Community 36"

Cohesion: 0.20
Nodes (3): OrganizerController, Roles, TicketsController

### Community 37 - "Community 37"

Cohesion: 0.21
Nodes (11): extractCityFromLocation(), fetchPublicEvents(), normalizeEventItem(), PublicEventItem, PublicEventsFilters, RawBackendEvent, usePublicEvents(), GateScannerPage() (+3 more)

### Community 38 - "Community 38"

Cohesion: 0.16
Nodes (10): Button, buttonClasses(), ButtonProps, ButtonSize, ButtonVariant, SIZE_CLASSES, VARIANT_CLASSES, CookieBanner() (+2 more)

### Community 39 - "Community 39"

Cohesion: 0.15
Nodes (7): AnalyticsModule, AuthModule, EventsModule, ExpiryModule, GateModule, Module, VenuesModule

### Community 40 - "Community 40"

Cohesion: 0.28
Nodes (2): Inject, Optional

### Community 41 - "Community 41"

Cohesion: 0.17
Nodes (8): apiBaseUrlSchema, realtimeUrlSchema, WebEnv, WebEnvSchema, MOCK_FEATURED_EVENTS, worker, handlers, mockUser

### Community 42 - "Community 42"

Cohesion: 0.27
Nodes (9): DynamicQrCard(), DynamicQrCardProps, isTerminalTicketStateError(), computeQrWindow(), computeServerQrWindow(), QrWindowState, ServerQrWindowParams, ServerQrWindowState (+1 more)

### Community 43 - "Community 43"

Cohesion: 0.25
Nodes (4): OnModuleDestroy, OnModuleInit, SEARCH_INDEX_JOB_OPTIONS, SearchIndexProcessor

### Community 44 - "Community 44"

Cohesion: 0.24
Nodes (7): CustomerLayout(), PRIMARY_NAV, PublicLayout(), AccountPage, CheckoutPage, customerRoutes, WalletPage

### Community 45 - "Community 45"

Cohesion: 0.20
Nodes (9): checkoutLatencyMs, funnelConflicts, funnelHoldsWon, funnelOrdersCompleted, funnelServerErrors, options, seedData, TOTAL_VUS (+1 more)

### Community 46 - "Community 46"

Cohesion: 0.20
Nodes (8): holdsConflicted, holdsSucceeded, options, seedData, serverErrors, TOTAL_VUS, users, validSeatHoldRate

### Community 47 - "Community 47"

Cohesion: 0.31
Nodes (7): computeNextIndexName(), getExistingAliasIndices(), getMatchingVersionedIndices(), main(), reindexEvents(), ReindexOptions, ReindexResult

### Community 48 - "Community 48"

Cohesion: 0.20
Nodes (8): CreateResaleListingDto, CreateResaleListingSchema, LedgerEntryKind, PurchaseResaleListingDto, PurchaseResaleListingSchema, ResaleListingStatus, UpdateResaleListingDto, UpdateResaleListingSchema

### Community 49 - "Community 49"

Cohesion: 0.27
Nodes (1): TicketsService

### Community 50 - "Community 50"

Cohesion: 0.28
Nodes (6): ProtectedRoute(), ProtectedRouteProps, GateLayout(), NotFoundPage(), gateRoutes, GateScannerPage

### Community 51 - "Community 51"

Cohesion: 0.33
Nodes (1): MediaService

### Community 52 - "Community 52"

Cohesion: 0.22
Nodes (3): HoldExpiryProcessor, OnModuleDestroy, OnModuleInit

### Community 53 - "Community 53"

Cohesion: 0.22
Nodes (8): EventSeatsHoldBody, EventSeatsHoldBodySchema, HoldRequest, HoldRequestSchema, HoldResponse, HoldResponseSchema, ReleaseSeatsRequest, ReleaseSeatsRequestSchema

### Community 54 - "Community 54"

Cohesion: 0.28
Nodes (8): EventPoster(), EventPosterProps, formatDateStamp(), getShortPosterLines(), POSTER_THEMES, PosterTheme, resolvePosterTheme(), THEME_SURFACE

### Community 55 - "Community 55"

Cohesion: 0.36
Nodes (3): BloomService, OnApplicationBootstrap, RedisWithBloomCommands

### Community 56 - "Community 56"

Cohesion: 0.36
Nodes (6): isSensitiveField(), LogRedactionInterceptor, NestInterceptor, redactSensitiveData(), sanitizeUrl(), SENSITIVE_KEYS

### Community 57 - "Community 57"

Cohesion: 0.25
Nodes (7): holdsConflicted, holdsWon, options, seedData, serverErrors, TOTAL_VUS, users

### Community 58 - "Community 58"

Cohesion: 0.25
Nodes (7): options, seedData, TOTAL_VUS, users, wsBroadcastLatencyMs, wsBroadcastsReceived, wsConnectionsEstablished

### Community 59 - "Community 59"

Cohesion: 0.25
Nodes (7): ALLOWED_MEDIA_MIME_TYPES, AllowedMediaMimeType, GenerateUploadUrlRequest, GenerateUploadUrlRequestSchema, GenerateUploadUrlResponse, GenerateUploadUrlResponseSchema, MediaPurpose

### Community 60 - "Community 60"

Cohesion: 0.29
Nodes (7): applyDocumentMeta(), FALLBACK_META, PageMeta, ROUTE_META, RouteMetaManager(), setMetaContent(), usePageMeta()

### Community 61 - "Community 61"

Cohesion: 0.39
Nodes (6): InternalSeatNode, InternalVenueLayout, InvalidLayoutError, parseLayout(), serializeLayout(), validateSectionConstraints()

### Community 62 - "Community 62"

Cohesion: 0.36
Nodes (1): VenuesService

### Community 63 - "Community 63"

Cohesion: 0.33
Nodes (4): AuditLogInterceptor, BusinessAuditMapping, mapRouteToBusinessActivity(), NestInterceptor

### Community 64 - "Community 64"

Cohesion: 0.29
Nodes (2): CheckoutService, SeatUpdatePubSubPayload

### Community 65 - "Community 65"

Cohesion: 0.29
Nodes (5): cn(), Modal(), ModalProps, Skeleton(), SkeletonProps

### Community 66 - "Community 66"

Cohesion: 0.33
Nodes (1): OrdersService

### Community 67 - "Community 67"

Cohesion: 0.29
Nodes (4): GeneratedSeat, GridSectionConfig, Point, RadialSectionConfig

### Community 68 - "Community 68"

Cohesion: 0.33
Nodes (3): EventEmitter, MockRedisSubscriber, SharedPubSubBus

### Community 69 - "Community 69"

Cohesion: 0.43
Nodes (5): convexHull(), crossProduct(), SectionAggregate, sectionAggregates(), BoundingBox

### Community 70 - "Community 70"

Cohesion: 0.33
Nodes (2): AuditService, RecordAuditLogParams

### Community 71 - "Community 71"

Cohesion: 0.40
Nodes (1): GateService

### Community 72 - "Community 72"

Cohesion: 0.33
Nodes (2): OnModuleDestroy, SearchModule

### Community 73 - "Community 73"

Cohesion: 0.33
Nodes (3): IoAdapter, RealtimeIoAdapter, SOCKET_CORS_OPTIONS

### Community 74 - "Community 74"

Cohesion: 0.33
Nodes (3): Env, envSchema, optionalNonEmptyString

### Community 75 - "Community 75"

Cohesion: 0.33
Nodes (5): Badge(), BadgeProps, BadgeVariant, SEAT_CHIP, VARIANT_CLASSES

### Community 76 - "Community 76"

Cohesion: 0.40
Nodes (3): AdminModule, BloomModule, Global

### Community 77 - "Community 77"

Cohesion: 0.50
Nodes (4): ForbiddenPage(), ForbiddenPageProps, formatRoleLabel(), ROLE_LABELS

### Community 78 - "Community 78"

Cohesion: 0.40
Nodes (3): Catch, ExceptionFilter, GlobalHttpExceptionFilter

### Community 79 - "Community 79"

Cohesion: 0.40
Nodes (2): CheckoutModule, OnModuleDestroy

### Community 80 - "Community 80"

Cohesion: 0.40
Nodes (2): DatabaseModule, OnModuleDestroy

### Community 81 - "Community 81"

Cohesion: 0.50
Nodes (2): CanActivate, OwnershipGuard

### Community 82 - "Community 82"

Cohesion: 0.50
Nodes (1): HealthService

### Community 83 - "Community 83"

Cohesion: 0.40
Nodes (2): OnModuleDestroy, WorkerInfraModule

### Community 84 - "Community 84"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb9InitVenuesEvents1794836850000

### Community 85 - "Community 85"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb3InitUsers1794837000000

### Community 86 - "Community 86"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb10InitOrders1794936850000

### Community 87 - "Community 87"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb14InitTicketsGateScans1795036850000

### Community 88 - "Community 88"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb15InitResaleLedger1795136850000

### Community 89 - "Community 89"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb16InitAdminAudit1795136850000

### Community 90 - "Community 90"

Cohesion: 0.40
Nodes (2): MigrationInterface, Utb17AddTicketUniqueSeatIdx1795236850000

### Community 91 - "Community 91"

Cohesion: 0.40
Nodes (2): MigrationInterface, UTB23OrganizerApplications1795436850000

### Community 92 - "Community 92"

Cohesion: 0.40
Nodes (3): AuthenticatedUser, ResaleController, UseInterceptors

### Community 93 - "Community 93"

Cohesion: 0.40
Nodes (4): Document, VenueLayoutDocument, VenueLayoutModel, VenueLayoutSchema

### Community 94 - "Community 94"

Cohesion: 0.60
Nodes (4): CryptoWithArgon2, hashPassword(), seedDev(), upsertUser()

### Community 95 - "Community 95"

Cohesion: 0.40
Nodes (4): EntryVelocityBucket, HoldStats, OrganizerAnalyticsResponse, ResaleStats

### Community 96 - "Community 96"

Cohesion: 0.60
Nodes (4): CryptoWithArgon2, hashPassword(), seedDev(), upsertUser()

### Community 97 - "Community 97"

Cohesion: 0.40
Nodes (2): JwtPayload, JwtStrategy

### Community 98 - "Community 98"

Cohesion: 0.40
Nodes (3): RedisThrottlerStorageService, ThrottlerStorage, ThrottlerStorageRecord

### Community 99 - "Community 99"

Cohesion: 0.40
Nodes (4): SIZE_CLASSES, Spinner(), SpinnerProps, SpinnerSize

### Community 100 - "Community 100"

Cohesion: 0.40
Nodes (1): VenuesController

### Community 101 - "Community 101"

Cohesion: 0.50
Nodes (2): FAQ_ITEMS, FaqItem

### Community 102 - "Community 102"

Cohesion: 0.50
Nodes (2): EVENTS_INDEX_MAPPINGS, EVENTS_INDEX_SETTINGS

### Community 103 - "Community 103"

Cohesion: 0.50
Nodes (2): EVENTS_INDEX_MAPPINGS, EVENTS_INDEX_SETTINGS

### Community 104 - "Community 104"

Cohesion: 0.50
Nodes (3): ErrorCode, ErrorEnvelope, ErrorEnvelopeSchema

### Community 105 - "Community 105"

Cohesion: 0.50
Nodes (1): ErrorBoundary

### Community 106 - "Community 106"

Cohesion: 0.50
Nodes (3): SegmentedControl(), SegmentedControlProps, SegmentedOption

### Community 107 - "Community 107"

Cohesion: 0.50
Nodes (3): Select, SelectOption, SelectProps

### Community 109 - "Community 109"

Cohesion: 0.67
Nodes (2): CreateEventDto, EventActor

### Community 110 - "Community 110"

Cohesion: 0.67
Nodes (2): CreateVenueDto, VenueActor

### Community 111 - "Community 111"

Cohesion: 0.67
Nodes (1): PILLARS

### Community 112 - "Community 112"

Cohesion: 0.67
Nodes (1): CAPABILITIES

### Community 113 - "Community 113"

Cohesion: 0.67
Nodes (1): SECTIONS

### Community 114 - "Community 114"

Cohesion: 0.67
Nodes (1): CLAUSES

### Community 117 - "Community 117"

Cohesion: 1.00
Nodes (1): config

### Community 118 - "Community 118"

Cohesion: 1.00
Nodes (1): config

### Community 119 - "Community 119"

Cohesion: 1.00
Nodes (1): config

### Community 120 - "Community 120"

Cohesion: 1.00
Nodes (1): config

### Community 121 - "Community 121"

Cohesion: 1.00
Nodes (1): CurrentUser

### Community 124 - "Community 124"

Cohesion: 1.00
Nodes (1): CheckoutDto

### Community 125 - "Community 125"

Cohesion: 1.00
Nodes (1): GenerateUploadUrlDto

### Community 126 - "Community 126"

Cohesion: 1.00
Nodes (1): LoginDto

### Community 127 - "Community 127"

Cohesion: 1.00
Nodes (1): RegisterDto

### Community 128 - "Community 128"

Cohesion: 1.00
Nodes (1): ScanTicketDto

### Community 129 - "Community 129"

Cohesion: 1.00
Nodes (1): E2E_SCENARIOS

### Community 130 - "Community 130"

Cohesion: 1.00
Nodes (1): GatewayModule

### Community 131 - "Community 131"

Cohesion: 1.00
Nodes (1): HealthModule

### Community 132 - "Community 132"

Cohesion: 1.00
Nodes (1): MediaModule

### Community 133 - "Community 133"

Cohesion: 1.00
Nodes (1): OrdersModule

### Community 134 - "Community 134"

Cohesion: 1.00
Nodes (1): config

### Community 135 - "Community 135"

Cohesion: 1.00
Nodes (1): config

### Community 136 - "Community 136"

Cohesion: 1.00
Nodes (1): ResaleModule

### Community 137 - "Community 137"

Cohesion: 1.00
Nodes (1): adminRoutes

### Community 139 - "Community 139"

Cohesion: 1.00
Nodes (1): AppModule

### Community 140 - "Community 140"

Cohesion: 1.00
Nodes (1): TicketsModule

### Community 141 - "Community 141"

Cohesion: 1.00
Nodes (1): config

### Community 143 - "Community 143"

Cohesion: 1.00
Nodes (1): config

## Knowledge Gaps

- **410 isolated node(s):** `config`, `RedisWithBloomCommands`, `SENSITIVE_KEYS`, `SENSITIVE_FIELD_NAMES`, `OtelNestLoggerOptions` (+405 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 21`** (1 nodes): `AuthService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 22`** (2 nodes): `AdminActor`, `AdminService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 40`** (2 nodes): `Inject`, `Optional`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 49`** (1 nodes): `TicketsService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 51`** (1 nodes): `MediaService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 62`** (1 nodes): `VenuesService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 64`** (2 nodes): `CheckoutService`, `SeatUpdatePubSubPayload`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 66`** (1 nodes): `OrdersService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 70`** (2 nodes): `AuditService`, `RecordAuditLogParams`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 71`** (1 nodes): `GateService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 72`** (2 nodes): `OnModuleDestroy`, `SearchModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 79`** (2 nodes): `CheckoutModule`, `OnModuleDestroy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 80`** (2 nodes): `DatabaseModule`, `OnModuleDestroy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 81`** (2 nodes): `CanActivate`, `OwnershipGuard`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 82`** (1 nodes): `HealthService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 83`** (2 nodes): `OnModuleDestroy`, `WorkerInfraModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 84`** (2 nodes): `MigrationInterface`, `Utb9InitVenuesEvents1794836850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 85`** (2 nodes): `MigrationInterface`, `Utb3InitUsers1794837000000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 86`** (2 nodes): `MigrationInterface`, `Utb10InitOrders1794936850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 87`** (2 nodes): `MigrationInterface`, `Utb14InitTicketsGateScans1795036850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 88`** (2 nodes): `MigrationInterface`, `Utb15InitResaleLedger1795136850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 89`** (2 nodes): `MigrationInterface`, `Utb16InitAdminAudit1795136850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 90`** (2 nodes): `MigrationInterface`, `Utb17AddTicketUniqueSeatIdx1795236850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 91`** (2 nodes): `MigrationInterface`, `UTB23OrganizerApplications1795436850000`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 97`** (2 nodes): `JwtPayload`, `JwtStrategy`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 100`** (1 nodes): `VenuesController`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 101`** (2 nodes): `FAQ_ITEMS`, `FaqItem`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 102`** (2 nodes): `EVENTS_INDEX_MAPPINGS`, `EVENTS_INDEX_SETTINGS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 103`** (2 nodes): `EVENTS_INDEX_MAPPINGS`, `EVENTS_INDEX_SETTINGS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 105`** (1 nodes): `ErrorBoundary`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 109`** (2 nodes): `CreateEventDto`, `EventActor`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 110`** (2 nodes): `CreateVenueDto`, `VenueActor`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 111`** (1 nodes): `PILLARS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 112`** (1 nodes): `CAPABILITIES`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 113`** (1 nodes): `SECTIONS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 114`** (1 nodes): `CLAUSES`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 117`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 118`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 119`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 120`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 121`** (1 nodes): `CurrentUser`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 124`** (1 nodes): `CheckoutDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 125`** (1 nodes): `GenerateUploadUrlDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 126`** (1 nodes): `LoginDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 127`** (1 nodes): `RegisterDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 128`** (1 nodes): `ScanTicketDto`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 129`** (1 nodes): `E2E_SCENARIOS`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 130`** (1 nodes): `GatewayModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 131`** (1 nodes): `HealthModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 132`** (1 nodes): `MediaModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 133`** (1 nodes): `OrdersModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 134`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 135`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 136`** (1 nodes): `ResaleModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 137`** (1 nodes): `adminRoutes`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 139`** (1 nodes): `AppModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 140`** (1 nodes): `TicketsModule`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 141`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 143`** (1 nodes): `config`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `EventsService` connect `Community 14` to `Community 5`, `Community 40`, `Community 23`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Why does `SearchService` connect `Community 15` to `Community 23`, `Community 40`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **What connects `config`, `RedisWithBloomCommands`, `SENSITIVE_KEYS` to the rest of the system?**
  _410 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06883116883116883 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05496828752642706 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08456659619450317 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.0919661733615222 - nodes in this community are weakly interconnected._
