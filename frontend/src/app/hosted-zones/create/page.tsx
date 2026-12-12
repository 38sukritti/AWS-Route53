"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { HostedZoneForm } from "@/components/hosted-zones/HostedZoneForm";
import { useToast } from "@/context/ToastContext";
import { ApiError } from "@/services/api";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { HostedZoneCreatePayload } from "@/types/hosted-zone";

export default function CreateHostedZonePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (payload: HostedZoneCreatePayload) => {
    setServerError(null);
    try {
      const created = await hostedZonesService.create(payload);
      showToast({
        title: "Hosted zone created",
        message: `${created.domain_name} (${created.zone_id}) created`,
        variant: "success",
      });
      router.push(`/hosted-zones/${encodeURIComponent(created.zone_id)}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to create hosted zone";
      setServerError(msg);
      showToast({ title: "Creation failed", message: msg, variant: "error" });
    }
  };

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "Hosted zones", href: "/hosted-zones" },
          { label: "Create hosted zone" },
        ]}
      />

      <div className="max-w-3xl">
        <div className="mb-4">
          <h1 className="text-xl font-bold">Create hosted zone</h1>
          <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-0.5">
            A hosted zone tells Route 53 how to respond to DNS queries for a domain such as example.com.
          </p>
        </div>

        <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 sm:p-6">
          <HostedZoneForm
            mode="create"
            onSubmit={handleSubmit}
            onCancel={() => router.push("/hosted-zones")}
            serverError={serverError}
          />
        </div>
      </div>
    </AppLayout>
  );
}
