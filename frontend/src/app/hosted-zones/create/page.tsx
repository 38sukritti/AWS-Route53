"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { HostedZoneForm } from "@/components/hosted-zones/HostedZoneForm";
import { useToast } from "@/context/ToastContext";
import { recordConsoleAction } from "@/lib/console-recorder";
import { ApiError } from "@/services/api";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { HostedZoneCreatePayload } from "@/types/hosted-zone";

interface ZoneTagRow {
  id: number;
  key: string;
  value: string;
}

export default function CreateHostedZonePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [tagsExpanded, setTagsExpanded] = useState(true);
  const [tags, setTags] = useState<ZoneTagRow[]>([]);

  const handleSubmit = async (payload: HostedZoneCreatePayload) => {
    setServerError(null);
    try {
      const created = await hostedZonesService.create(payload);
      recordConsoleAction({
        operation: "CreateHostedZone",
        type: "Write",
        region: created.vpc_region || "us-east-1",
        target: created.domain_name,
        cliCommand: `aws route53 create-hosted-zone --name ${created.domain_name} --caller-reference "z-${created.zone_id}"`,
        sdkSnippet: `await client.send(new CreateHostedZoneCommand({ Name: "${created.domain_name}", CallerReference: "${created.zone_id}" }));`,
        cfnSnippet: `  HostedZone${created.zone_id.replace(/[^a-zA-Z0-9]/g, "")}:\n    Type: AWS::Route53::HostedZone\n    Properties:\n      Name: "${created.domain_name}."`,
      });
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

      <div className="w-full space-y-5">
        <div>
          <h1 className="text-[22px] font-bold text-[#16191f] dark:text-white">
            Create hosted zone
          </h1>
          <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-1">
            A hosted zone tells Route 53 how to respond to DNS queries for a domain such as example.com.
          </p>
        </div>

        {/* Full-width Cloudscape Configuration Container */}
        <div className="w-full bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-5 sm:p-6 shadow-xs">
          <HostedZoneForm
            mode="create"
            onSubmit={handleSubmit}
            onCancel={() => router.push("/hosted-zones")}
            serverError={serverError}
          />
        </div>

        {/* Full-width Tags - optional AWS Container */}
        <div className="w-full bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[8px] p-5 sm:p-6 shadow-xs">
          <button
            type="button"
            onClick={() => setTagsExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              {tagsExpanded ? (
                <ChevronDown className="h-4 w-4 text-[#545b64]" />
              ) : (
                <ChevronRight className="h-4 w-4 text-[#545b64]" />
              )}
              <div>
                <h2 className="text-base font-bold text-[#16191f] dark:text-white">
                  Tags <span className="font-normal italic text-sm text-[#545b64] dark:text-[#aab7b8]">- optional</span>
                </h2>
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                  A tag is a label that you assign to an AWS resource for cost tracking and organization.
                </p>
              </div>
            </div>
          </button>

          {tagsExpanded && (
            <div className="mt-4 pt-4 border-t border-[#eaeded] dark:border-[#2a3644] space-y-3">
              {tags.length === 0 ? (
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
                  No tags associated with this hosted zone.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {tags.map((tag) => (
                    <div key={tag.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={tag.key}
                          onChange={(e) =>
                            setTags((prev) =>
                              prev.map((row) => (row.id === tag.id ? { ...row, key: e.target.value } : row))
                            )
                          }
                          placeholder="Key (e.g. Environment)"
                          className="w-full h-8 px-2.5 text-xs rounded-[4px] border border-[#879596] dark:border-[#414d5c] bg-white dark:bg-[#0f141a]"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={tag.value}
                          onChange={(e) =>
                            setTags((prev) =>
                              prev.map((row) => (row.id === tag.id ? { ...row, value: e.target.value } : row))
                            )
                          }
                          placeholder="Value (e.g. production)"
                          className="w-full h-8 px-2.5 text-xs rounded-[4px] border border-[#879596] dark:border-[#414d5c] bg-white dark:bg-[#0f141a]"
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((row) => row.id !== tag.id))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#d91515] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] rounded-[4px]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => setTags((prev) => [...prev, { id: Date.now(), key: "", value: "" }])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#879596] dark:border-[#414d5c] text-xs font-semibold hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add tag
              </button>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
