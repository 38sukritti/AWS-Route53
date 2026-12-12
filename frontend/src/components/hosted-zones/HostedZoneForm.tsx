"use client";

import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe, Lock } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import {
  HostedZoneEditFormValues,
  HostedZoneFormValues,
  hostedZoneEditSchema,
  hostedZoneFormSchema,
} from "@/lib/validations";
import { HostedZone, HostedZoneCreatePayload, HostedZoneUpdatePayload } from "@/types/hosted-zone";

const MOCK_VPCS = [
  { id: "vpc-0a1b2c3d4e5f67890", label: "vpc-0a1b2c3d4e5f67890 (prod-core-vpc)" },
  { id: "vpc-0f9e8d7c6b5a43210", label: "vpc-0f9e8d7c6b5a43210 (internal-services-vpc)" },
  { id: "vpc-08811223344556677", label: "vpc-08811223344556677 (staging-vpc)" },
];

const MOCK_REGIONS = [
  "us-east-1",
  "us-west-2",
  "eu-west-1",
  "ap-south-1",
  "ap-southeast-1",
];

interface HostedZoneCreateFormProps {
  mode: "create";
  onSubmit: (payload: HostedZoneCreatePayload) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
  serverError?: string | null;
}

interface HostedZoneEditFormProps {
  mode: "edit";
  initialZone: HostedZone;
  onSubmit: (payload: HostedZoneUpdatePayload) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
  serverError?: string | null;
}

export type HostedZoneFormProps = HostedZoneCreateFormProps | HostedZoneEditFormProps;

export function HostedZoneForm(props: HostedZoneFormProps) {
  if (props.mode === "edit") {
    return <EditHostedZoneForm {...props} />;
  }
  return <CreateHostedZoneForm {...props} />;
}

function CreateHostedZoneForm({
  onSubmit,
  onCancel,
  submitLabel = "Create hosted zone",
  serverError,
}: HostedZoneCreateFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HostedZoneFormValues>({
    resolver: zodResolver(hostedZoneFormSchema),
    defaultValues: {
      domain_name: "",
      description: "",
      zone_type: "PUBLIC",
      vpc_id: "vpc-0a1b2c3d4e5f67890",
      vpc_region: "us-east-1",
    },
  });

  const zoneType = watch("zone_type");
  const descriptionValue = watch("description") || "";

  const handleFormSubmit = async (values: HostedZoneFormValues) => {
    await onSubmit({
      domain_name: values.domain_name.trim(),
      description: values.description.trim(),
      zone_type: values.zone_type,
      vpc_id: values.zone_type === "PRIVATE" ? values.vpc_id?.trim() || "vpc-0a1b2c3d4e5f67890" : null,
      vpc_region: values.zone_type === "PRIVATE" ? values.vpc_region || "us-east-1" : null,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5" noValidate>
      <div className="border-b border-[#eaeded] dark:border-[#2a3644] pb-3">
        <h2 className="text-base font-bold text-[#16191f] dark:text-white">
          Hosted zone configuration
        </h2>
        <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
          A hosted zone is a container for records, and records contain information about how you want to route traffic for a domain, such as example.com, and its subdomains.
        </p>
      </div>

      {serverError && (
        <div className="p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 text-[#d91515] dark:text-[#ff6b6b] text-xs font-medium rounded-[4px]">
          {serverError}
        </div>
      )}

      <Input
        label="Domain name"
        placeholder="example.com"
        helperText="Enter the domain name you want to route traffic for (e.g., example.com or app.corp.io)."
        error={errors.domain_name?.message}
        {...register("domain_name")}
      />

      <div>
        <label
          htmlFor="hz-description"
          className="block text-[13px] font-semibold mb-1"
        >
          Description <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">- optional</span>
        </label>
        <textarea
          id="hz-description"
          rows={3}
          maxLength={500}
          placeholder="The hosted zone is used for..."
          className="w-full p-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3] focus:ring-1 focus:ring-[#0972d3]"
          {...register("description")}
        />
        <div className="mt-1 flex items-center justify-between text-[11px] text-[#545b64] dark:text-[#aab7b8]">
          <span>This value lets you distinguish hosted zones that have the same name.</span>
          <span>{descriptionValue.length}/500</span>
        </div>
        {errors.description && (
          <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.description.message}</p>
        )}
      </div>

      <div>
        <span className="block text-[13px] font-semibold mb-1">Type</span>
        <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mb-2.5">
          The type indicates whether you want to route traffic on the internet or in an Amazon VPC.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setValue("zone_type", "PUBLIC", { shouldValidate: true })}
            className={`text-left p-3.5 border rounded-[6px] transition-colors flex items-start gap-2.5 ${
              zoneType === "PUBLIC"
                ? "border-[#0972d3] dark:border-[#539fe5] bg-[#f2f8fd] dark:bg-[#1c2632]"
                : "border-[#d5dbdb] dark:border-[#2a3644] bg-white dark:bg-[#0f141a] hover:bg-[#fafafa] dark:hover:bg-[#1c2632]"
            }`}
          >
            <span
              className={`mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                zoneType === "PUBLIC"
                  ? "border-[#0972d3] bg-[#0972d3]"
                  : "border-[#879596] bg-white dark:bg-[#0f141a]"
              }`}
            >
              {zoneType === "PUBLIC" && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
            </span>
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-[13px]">
                <Globe className="h-3.5 w-3.5 text-[#0972d3] dark:text-[#539fe5]" />
                Public hosted zone
              </div>
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-1">
                A public hosted zone determines how traffic is routed on the internet.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setValue("zone_type", "PRIVATE", { shouldValidate: true })}
            className={`text-left p-3.5 border rounded-[6px] transition-colors flex items-start gap-2.5 ${
              zoneType === "PRIVATE"
                ? "border-[#0972d3] dark:border-[#539fe5] bg-[#f2f8fd] dark:bg-[#1c2632]"
                : "border-[#d5dbdb] dark:border-[#2a3644] bg-white dark:bg-[#0f141a] hover:bg-[#fafafa] dark:hover:bg-[#1c2632]"
            }`}
          >
            <span
              className={`mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                zoneType === "PRIVATE"
                  ? "border-[#0972d3] bg-[#0972d3]"
                  : "border-[#879596] bg-white dark:bg-[#0f141a]"
              }`}
            >
              {zoneType === "PRIVATE" && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
            </span>
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-[13px]">
                <Lock className="h-3.5 w-3.5 text-[#545b64] dark:text-[#aab7b8]" />
                Private hosted zone
              </div>
              <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-1">
                A private hosted zone determines how traffic is routed within an Amazon VPC (simulated).
              </p>
            </div>
          </button>
        </div>
      </div>

      {zoneType === "PRIVATE" && (
        <div className="p-4 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] space-y-3">
          <div>
            <h4 className="text-[13px] font-bold">
              VPCs to associate with the hosted zone (Simulated)
            </h4>
            <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
              Private hosted zones require a VPC association metadata entry. No live AWS VPC connection is performed.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="hz-vpc-region"
                className="block text-xs font-semibold mb-1"
              >
                VPC Region
              </label>
              <select
                id="hz-vpc-region"
                className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
                {...register("vpc_region")}
              >
                {MOCK_REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="hz-vpc-id"
                className="block text-xs font-semibold mb-1"
              >
                VPC ID
              </label>
              <input
                id="hz-vpc-id"
                list="mock-vpc-list"
                placeholder="vpc-0a1b2c3d4e5f67890"
                className="w-full h-8 px-2.5 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
                {...register("vpc_id")}
              />
              <datalist id="mock-vpc-list">
                {MOCK_VPCS.map((vpc) => (
                  <option key={vpc.id} value={vpc.id}>
                    {vpc.label}
                  </option>
                ))}
              </datalist>
              {errors.vpc_id && (
                <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.vpc_id.message}</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#eaeded] dark:border-[#2a3644]">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function EditHostedZoneForm({
  initialZone,
  onSubmit,
  onCancel,
  submitLabel = "Save changes",
  serverError,
}: HostedZoneEditFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HostedZoneEditFormValues>({
    resolver: zodResolver(hostedZoneEditSchema),
    defaultValues: {
      description: initialZone.description || "",
      zone_type: initialZone.zone_type,
      vpc_id: initialZone.vpc_id || "vpc-0a1b2c3d4e5f67890",
      vpc_region: initialZone.vpc_region || "us-east-1",
    },
  });

  useEffect(() => {
    reset({
      description: initialZone.description || "",
      zone_type: initialZone.zone_type,
      vpc_id: initialZone.vpc_id || "vpc-0a1b2c3d4e5f67890",
      vpc_region: initialZone.vpc_region || "us-east-1",
    });
  }, [initialZone, reset]);

  const zoneType = watch("zone_type");

  const handleFormSubmit = async (values: HostedZoneEditFormValues) => {
    await onSubmit({
      description: values.description.trim(),
      zone_type: values.zone_type,
      vpc_id: values.zone_type === "PRIVATE" ? values.vpc_id?.trim() || "vpc-0a1b2c3d4e5f67890" : null,
      vpc_region: values.zone_type === "PRIVATE" ? values.vpc_region || "us-east-1" : null,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <div className="p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 text-[#d91515] dark:text-[#ff6b6b] text-xs font-medium rounded-[4px]">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] text-xs">
        <div>
          <span className="text-[#545b64] dark:text-[#aab7b8] block">Domain name</span>
          <span className="font-bold">{initialZone.domain_name}</span>
        </div>
        <div>
          <span className="text-[#545b64] dark:text-[#aab7b8] block">Hosted zone ID</span>
          <span className="font-mono font-semibold">{initialZone.zone_id}</span>
        </div>
      </div>

      <div>
        <label
          htmlFor="edit-hz-description"
          className="block text-[13px] font-semibold mb-1"
        >
          Description / Comment
        </label>
        <textarea
          id="edit-hz-description"
          rows={3}
          className="w-full p-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3] focus:ring-1 focus:ring-[#0972d3]"
          {...register("description")}
        />
        {errors.description && (
          <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.description.message}</p>
        )}
      </div>

      <div>
        <span className="block text-[13px] font-semibold mb-1.5">Zone type</span>
        <div className="flex gap-3">
          {(["PUBLIC", "PRIVATE"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setValue("zone_type", t, { shouldValidate: true })}
              className={`px-3 py-1.5 text-xs font-semibold border rounded-[4px] ${
                zoneType === t
                  ? "border-[#0972d3] dark:border-[#539fe5] bg-[#f2f8fd] dark:bg-[#1c2632] text-[#0972d3] dark:text-[#539fe5]"
                  : "border-[#d5dbdb] dark:border-[#2a3644] bg-white dark:bg-[#0f141a] text-[#545b64] dark:text-[#aab7b8]"
              }`}
            >
              {t === "PUBLIC" ? "Public" : "Private"}
            </button>
          ))}
        </div>
      </div>

      {zoneType === "PRIVATE" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px]">
          <div>
            <label className="block text-xs font-semibold mb-1">VPC Region</label>
            <select
              className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
              {...register("vpc_region")}
            >
              {MOCK_REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">VPC ID</label>
            <input
              className="w-full h-8 px-2.5 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
              {...register("vpc_id")}
            />
            {errors.vpc_id && (
              <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.vpc_id.message}</p>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#eaeded] dark:border-[#2a3644]">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
