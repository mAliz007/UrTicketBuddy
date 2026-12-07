import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { OrderResponse } from "@urticketbuddy/contracts";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatLocalDateTime, formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/query";
import { Badge, Button, Input, Skeleton } from "@/components/ui";

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export function AccountPage() {
  const { user } = useAuth();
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
    onSuccess: () => {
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
      <header>
        <h1 className="text-2xl font-bold text-content">
          Account &amp; Orders
        </h1>
        <p className="text-sm text-content-muted">
          Manage your profile details and view past ticket purchases.
        </p>
      </header>

      <section className="max-w-xl space-y-4 rounded-2xl border border-border bg-surface-elevated p-6">
        <h2 className="text-base font-semibold text-content">Profile</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveProfileMutation.mutate();
          }}
          className="space-y-4"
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
              className={`text-xs ${
                profileBanner.tone === "error"
                  ? "text-red-500"
                  : "text-emerald-500"
              }`}
            >
              {profileBanner.text}
            </p>
          )}
          <Button type="submit" loading={saveProfileMutation.isPending}>
            Save Profile
          </Button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-content">Order History</h2>
        {ordersLoading ? (
          <Skeleton className="h-24 w-full rounded-2xl" />
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface-elevated p-8 text-center text-sm text-content-muted">
            You have no completed orders yet.
          </div>
        ) : (
          <ul className="space-y-3">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface-elevated p-4 text-sm"
              >
                <div>
                  <p className="font-mono text-xs text-content-muted">
                    Order #{order.id.slice(0, 8)}
                  </p>
                  <p className="font-semibold text-content">
                    {formatMoney(order.totalAmount, order.currency)}
                  </p>
                  <p className="text-xs text-content-muted">
                    {formatLocalDateTime(String(order.createdAt))}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="success">{order.status}</Badge>
                  <Link
                    to="/wallet"
                    className="focus-ring rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-brand-500 hover:bg-surface-muted"
                  >
                    View Tickets
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default AccountPage;
