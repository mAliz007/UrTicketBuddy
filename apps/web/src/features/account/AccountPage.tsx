import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OrderResponse } from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAuthStore } from "@/stores/authStore";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input, Skeleton, buttonClasses } from "@/components/ui";

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export function AccountPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [phone, setPhone] = useState("");
  const [profileBanner, setProfileBanner] = useState<{
    tone: "ok" | "error";
    text: string;
  } | null>(null);

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["users", "profile"],
    queryFn: () => api.get<UserProfile>(API_ENDPOINTS.users.profile),
    retry: false,
  });

  useEffect(() => {
    if (!profile) return;
    setFirstName(profile.firstName);
    setLastName(profile.lastName);
    setPhone(profile.phone ?? "");
  }, [profile]);

  const shownFirstName = profile?.firstName ?? user?.firstName ?? "";
  const shownLastName = profile?.lastName ?? user?.lastName ?? "";
  const shownEmail = profile?.email ?? user?.email ?? "";
  const shownPhone = profile?.phone ?? "";

  const { data: ordersRes, isLoading: ordersLoading } = useQuery<{
    items: OrderResponse[];
  }>({
    queryKey: queryKeys.orders.myList(1),
    queryFn: () =>
      api.get<{ items: OrderResponse[] }>(API_ENDPOINTS.orders.myOrders),
  });

  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      if (!firstName.trim() || !lastName.trim()) {
        throw new Error("First name and last name are required");
      }
      return api.put<UserProfile>(API_ENDPOINTS.users.profile, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || undefined,
      });
    },
    onSuccess: (updated) => {
      setFirstName(updated.firstName);
      setLastName(updated.lastName);
      setPhone(updated.phone ?? "");
      qc.setQueryData(["users", "profile"], updated);
      const authState = useAuthStore.getState();
      if (authState.user && authState.accessToken) {
        authState.setSession(
          {
            ...authState.user,
            firstName: updated.firstName,
            lastName: updated.lastName,
          },
          authState.accessToken,
        );
      }
      setIsEditing(false);
      setProfileBanner({ tone: "ok", text: "Profile updated successfully." });
    },
    onError: (err) => {
      setProfileBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not update profile",
      });
    },
  });

  const orders = ordersRes?.items ?? [];

  return (
    <div className="space-y-8">
      <header className="space-y-2 border-b border-border-strong pb-6">
        <p className="eyebrow">Member Ledger</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          Account &amp; Orders
        </h1>
        <p className="text-sm text-content-muted">
          Manage your profile details and view past ticket purchases.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
        {/* Profile Card */}
        <section className="self-start overflow-hidden rounded-md border border-border-strong bg-surface-elevated">
          <div className="flex items-center justify-between bg-ink px-5 py-4 text-paper">
            <div>
              <h2 className="font-display text-base font-extrabold text-paper">
                Profile
              </h2>
              {(profile?.email || user?.email) && (
                <p className="mt-0.5 font-mono text-xs text-paper-dim">
                  {profile?.email ?? user?.email}
                </p>
              )}
            </div>
            {user?.role && <Badge variant="brand">{user.role}</Badge>}
          </div>

          {!isEditing ? (
            <div className="space-y-4 p-5">
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="label-mono">Full Name</dt>
                  <dd className="mt-1 font-semibold text-content">
                    {`${shownFirstName} ${shownLastName}`.trim() || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="label-mono">Email</dt>
                  <dd className="mt-1 font-mono text-xs text-content">
                    {shownEmail || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="label-mono">Phone</dt>
                  <dd className="mt-1 font-mono text-xs text-content">
                    {shownPhone || "Not provided"}
                  </dd>
                </div>
              </dl>
              {profileBanner && (
                <p
                  role={profileBanner.tone === "error" ? "alert" : "status"}
                  className={`rounded border border-l-4 border-border p-2.5 text-xs font-medium ${
                    profileBanner.tone === "error"
                      ? "border-l-red-500 bg-red-500/10 text-red-600 dark:text-red-400"
                      : "border-l-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {profileBanner.text}
                </p>
              )}
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setProfileBanner(null);
                  setFirstName(shownFirstName);
                  setLastName(shownLastName);
                  setPhone(shownPhone);
                  setIsEditing(true);
                }}
              >
                Edit Profile
              </Button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveProfileMutation.mutate();
              }}
              className="space-y-4 p-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="First Name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <Input
                  label="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
              <Input
                label="Phone (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {profileBanner && (
                <p
                  role={profileBanner.tone === "error" ? "alert" : "status"}
                  className={`rounded border border-l-4 border-border p-2.5 text-xs font-medium ${
                    profileBanner.tone === "error"
                      ? "border-l-red-500 bg-red-500/10 text-red-600 dark:text-red-400"
                      : "border-l-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {profileBanner.text}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setFirstName(shownFirstName);
                    setLastName(shownLastName);
                    setPhone(shownPhone);
                    setProfileBanner(null);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={saveProfileMutation.isPending}>
                  Save Profile
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Order History Ledger */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-border pb-3">
            <h2 className="heading-xl text-2xl text-content">Order History</h2>
            <span className="font-mono text-xs uppercase tracking-label text-content-muted tabular">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </span>
          </div>

          {ordersLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-surface-elevated p-10 text-center text-sm text-content-muted">
              You have no completed orders yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li key={order.id} className="ticket-lift">
                  <div
                    className="ticket-notch-x flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-surface-elevated p-5 text-sm"
                    style={{ "--notch-x": "74%" } as React.CSSProperties}
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-content-muted">
                        Order #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="font-display text-xl font-extrabold text-content tabular">
                        {formatMoney(order.totalAmount, order.currency)}
                      </p>
                      <p className="font-mono text-xs text-content-muted">
                        {formatLocalDateTime(String(order.createdAt))}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="success">{order.status}</Badge>
                      <Link
                        to="/wallet"
                        className={buttonClasses("secondary", "sm")}
                      >
                        View Tickets
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default AccountPage;
