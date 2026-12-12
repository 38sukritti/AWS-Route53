"use client";

import React, { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/common/Button";
import { DnsRecordFormValues, dnsRecordFormSchema } from "@/lib/validations";
import { extractSubdomainPrefix } from "@/lib/utils";
import {
  CaaRecordValue,
  DnsRecord,
  DnsRecordCreatePayload,
  MxRecordValue,
  ROUTING_POLICIES,
  RecordType,
  SUPPORTED_RECORD_TYPES,
  SimpleRecordValue,
  SoaRecordValue,
  SrvRecordValue,
} from "@/types/dns-record";

interface DNSRecordFormProps {
  zoneDomain: string;
  initialRecord?: DnsRecord | null;
  onSubmit: (payload: DnsRecordCreatePayload) => Promise<void>;
  onCancel: () => void;
  serverError?: string | null;
}

const TTL_PRESETS = [
  { label: "1m (60)", value: 60 },
  { label: "5m (300)", value: 300 },
  { label: "1h (3600)", value: 3600 },
  { label: "24h (86400)", value: 86400 },
];

const SIMPLE_PLACEHOLDERS: Record<string, string> = {
  A: "192.0.2.1",
  AAAA: "2001:db8::1",
  CNAME: "target.example.com",
  TXT: "v=spf1 include:amazonses.com ~all",
  NS: "ns-1024.awsdns-00.org",
  PTR: "server-01.example.com",
};

function buildDefaults(zoneDomain: string, initialRecord?: DnsRecord | null): DnsRecordFormValues {
  const defaultSoa: SoaRecordValue = {
    mname: "ns-101.awsdns-mock.net.",
    rname: "hostmaster.awsdns-mock.com.",
    serial: 1,
    refresh: 7200,
    retry: 900,
    expire: 1209600,
    minimum: 86400,
  };

  if (!initialRecord) {
    return {
      record_name: "",
      record_type: "A",
      ttl: 300,
      routing_policy: "Simple",
      differentiator: "",
      is_alias: false,
      alias_target: "",
      health_check_id: "",
      evaluate_target_health: false,
      is_protected: false,
      simple_values: [{ value: "" }],
      mx_values: [{ priority: 10, host: "" }],
      srv_values: [{ priority: 10, weight: 5, port: 443, target: "" }],
      caa_values: [{ flags: 0, tag: "issue", value: "" }],
      soa_values: defaultSoa,
    };
  }

  const rtype = initialRecord.record_type;
  const firstSoa =
    rtype === "SOA" && initialRecord.record_values.length > 0
      ? (initialRecord.record_values[0] as SoaRecordValue)
      : defaultSoa;

  return {
    record_name: extractSubdomainPrefix(initialRecord.record_name, zoneDomain),
    record_type: rtype,
    ttl: initialRecord.ttl,
    routing_policy: initialRecord.routing_policy || "Simple",
    differentiator: initialRecord.differentiator || "",
    is_alias: Boolean(initialRecord.is_alias),
    alias_target: initialRecord.alias_target || "",
    health_check_id: initialRecord.health_check_id || "",
    evaluate_target_health: Boolean(initialRecord.evaluate_target_health),
    is_protected: Boolean(initialRecord.is_protected),
    simple_values:
      !initialRecord.is_alias &&
      rtype !== "MX" &&
      rtype !== "SRV" &&
      rtype !== "CAA" &&
      rtype !== "SOA" &&
      initialRecord.record_values.length > 0
        ? (initialRecord.record_values as SimpleRecordValue[]).map((v) => ({ value: v.value }))
        : [{ value: "" }],
    mx_values:
      rtype === "MX" && initialRecord.record_values.length > 0
        ? (initialRecord.record_values as MxRecordValue[]).map((v) => ({
            priority: v.priority,
            host: v.host,
          }))
        : [{ priority: 10, host: "" }],
    srv_values:
      rtype === "SRV" && initialRecord.record_values.length > 0
        ? (initialRecord.record_values as SrvRecordValue[]).map((v) => ({
            priority: v.priority,
            weight: v.weight,
            port: v.port,
            target: v.target,
          }))
        : [{ priority: 10, weight: 5, port: 443, target: "" }],
    caa_values:
      rtype === "CAA" && initialRecord.record_values.length > 0
        ? (initialRecord.record_values as CaaRecordValue[]).map((v) => ({
            flags: v.flags,
            tag: v.tag,
            value: v.value,
          }))
        : [{ flags: 0, tag: "issue", value: "" }],
    soa_values: {
      mname: firstSoa.mname || defaultSoa.mname,
      rname: firstSoa.rname || defaultSoa.rname,
      serial: Number(firstSoa.serial ?? defaultSoa.serial),
      refresh: Number(firstSoa.refresh ?? defaultSoa.refresh),
      retry: Number(firstSoa.retry ?? defaultSoa.retry),
      expire: Number(firstSoa.expire ?? defaultSoa.expire),
      minimum: Number(firstSoa.minimum ?? defaultSoa.minimum),
    },
  };
}

export function DNSRecordForm({
  zoneDomain,
  initialRecord,
  onSubmit,
  onCancel,
  serverError,
}: DNSRecordFormProps) {
  const isEditing = Boolean(initialRecord);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DnsRecordFormValues>({
    resolver: zodResolver(dnsRecordFormSchema),
    defaultValues: buildDefaults(zoneDomain, initialRecord),
  });

  useEffect(() => {
    reset(buildDefaults(zoneDomain, initialRecord));
  }, [zoneDomain, initialRecord, reset]);

  const recordType = watch("record_type");
  const isAlias = watch("is_alias");
  const routingPolicy = watch("routing_policy");

  const simpleArray = useFieldArray({ control, name: "simple_values" });
  const mxArray = useFieldArray({ control, name: "mx_values" });
  const srvArray = useFieldArray({ control, name: "srv_values" });
  const caaArray = useFieldArray({ control, name: "caa_values" });

  const handleFormSubmit = async (values: DnsRecordFormValues) => {
    let record_values: DnsRecordCreatePayload["record_values"] = [];

    if (!values.is_alias) {
      if (values.record_type === "MX") {
        record_values = values.mx_values.map((item) => ({
          priority: Number(item.priority),
          host: item.host.trim(),
        }));
      } else if (values.record_type === "SRV") {
        record_values = values.srv_values.map((item) => ({
          priority: Number(item.priority),
          weight: Number(item.weight),
          port: Number(item.port),
          target: item.target.trim(),
        }));
      } else if (values.record_type === "CAA") {
        record_values = values.caa_values.map((item) => ({
          flags: Number(item.flags),
          tag: item.tag,
          value: item.value.trim(),
        }));
      } else if (values.record_type === "SOA") {
        record_values = [
          {
            mname: values.soa_values.mname.trim(),
            rname: values.soa_values.rname.trim(),
            serial: Number(values.soa_values.serial),
            refresh: Number(values.soa_values.refresh),
            retry: Number(values.soa_values.retry),
            expire: Number(values.soa_values.expire),
            minimum: Number(values.soa_values.minimum),
          },
        ];
      } else {
        record_values = values.simple_values.map((item) => ({
          value: item.value.trim(),
        }));
      }
    }

    await onSubmit({
      record_name: values.record_name.trim(),
      record_type: values.record_type,
      ttl: Number(values.ttl),
      routing_policy: values.routing_policy,
      differentiator: values.differentiator.trim(),
      is_alias: values.is_alias,
      alias_target: values.is_alias ? values.alias_target.trim() : "",
      health_check_id: values.health_check_id.trim(),
      evaluate_target_health: values.evaluate_target_health,
      is_protected: values.is_protected,
      record_values,
    });
  };

  const isSimpleType =
    recordType !== "MX" &&
    recordType !== "SRV" &&
    recordType !== "CAA" &&
    recordType !== "SOA";

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
      {serverError && (
        <div className="p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 text-[#d91515] dark:text-[#ff6b6b] text-xs font-medium rounded-[4px]">
          {serverError}
        </div>
      )}

      {/* Record Name with AWS Route 53 domain suffix */}
      <div>
        <label
          htmlFor="dns-record-name"
          className="block text-[13px] font-semibold mb-1"
        >
          Record name
        </label>
        <div className="flex items-stretch">
          <input
            id="dns-record-name"
            type="text"
            placeholder="subdomain (leave blank for apex)"
            className="flex-1 min-w-0 h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-r-0 border-[#879596] dark:border-[#414d5c] rounded-l-[4px] focus:outline-none focus:border-[#0972d3] focus:ring-1 focus:ring-[#0972d3]"
            {...register("record_name")}
          />
          <span className="inline-flex items-center px-2.5 bg-[#f2f3f3] dark:bg-[#1c2632] border border-[#879596] dark:border-[#414d5c] rounded-r-[4px] text-xs font-mono text-[#545b64] dark:text-[#aab7b8] truncate max-w-[160px]">
            .{zoneDomain}
          </span>
        </div>
        {errors.record_name ? (
          <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.record_name.message}</p>
        ) : (
          <p className="mt-1 text-[11px] text-[#545b64] dark:text-[#aab7b8]">
            Leave blank to create a record at the zone apex ({zoneDomain}). Wildcards like * are supported.
          </p>
        )}
      </div>

      {/* Record Type & TTL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="dns-record-type"
            className="block text-[13px] font-semibold mb-1"
          >
            Record type
          </label>
          <select
            id="dns-record-type"
            aria-label="Record type"
            className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
            {...register("record_type")}
          >
            {SUPPORTED_RECORD_TYPES.map((type: RecordType) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
            <label
              htmlFor="dns-record-ttl"
              className="text-[13px] font-semibold"
            >
              TTL (seconds)
            </label>
            <div className="flex items-center gap-1">
              {TTL_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setValue("ttl", preset.value, { shouldValidate: true })}
                  className="px-1.5 py-0.5 text-[10px] font-medium bg-[#f2f3f3] dark:bg-[#1c2632] hover:bg-[#eaeded] dark:hover:bg-[#232f3e] border border-[#d5dbdb] dark:border-[#414d5c] rounded-[2px]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <input
            id="dns-record-ttl"
            type="number"
            min={0}
            disabled={isAlias}
            className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3] disabled:opacity-60 disabled:bg-[#f2f3f3] dark:disabled:bg-[#1c2632]"
            {...register("ttl")}
          />
          {errors.ttl && (
            <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.ttl.message}</p>
          )}
        </div>
      </div>

      {/* Alias Toggle */}
      <div className="p-3 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] flex flex-wrap items-center justify-between gap-3">
        <div>
          <label htmlFor="dns-is-alias" className="text-[13px] font-semibold block">
            Alias
          </label>
          <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8]">
            Route traffic to an AWS resource (CloudFront distribution, ELB, or S3 website endpoint) instead of explicit values.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            id="dns-is-alias"
            type="checkbox"
            className="h-4 w-4 accent-[#0972d3]"
            {...register("is_alias")}
          />
          <span>{isAlias ? "Alias enabled (Yes)" : "Standard record (No)"}</span>
        </label>
      </div>

      {/* Dynamic Value Editor per Record Type (or Alias Target) */}
      <div className="p-3.5 bg-[#fafafa] dark:bg-[#1c2632] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold">
            {isAlias ? "Route traffic to (Alias target)" : `Value (${recordType})`}
          </span>
          {!isAlias && recordType !== "CNAME" && recordType !== "SOA" && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<Plus className="h-3 w-3" />}
              onClick={() => {
                if (isSimpleType) simpleArray.append({ value: "" });
                else if (recordType === "MX") mxArray.append({ priority: 10, host: "" });
                else if (recordType === "SRV")
                  srvArray.append({ priority: 10, weight: 5, port: 443, target: "" });
                else if (recordType === "CAA")
                  caaArray.append({ flags: 0, tag: "issue", value: "" });
              }}
            >
              Add value
            </Button>
          )}
        </div>

        {isAlias ? (
          <div>
            <input
              id="dns-alias-target"
              type="text"
              placeholder="d111111abcdef8.cloudfront.net"
              aria-label="Alias target"
              className="w-full h-8 px-2.5 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
              {...register("alias_target")}
            />
            {errors.alias_target ? (
              <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                {errors.alias_target.message}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#545b64] dark:text-[#aab7b8]">
                Simulated alias endpoint target hostname. TTL is managed automatically for alias records.
              </p>
            )}
          </div>
        ) : (
          <>

        {/* Simple single-field record types: A, AAAA, CNAME, TXT, NS, PTR */}
        {isSimpleType && (
          <div className="space-y-2">
            {simpleArray.fields.map((field, index) => (
              <div key={field.id} className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    placeholder={SIMPLE_PLACEHOLDERS[recordType] || "Enter value"}
                    aria-label={`Record value ${index + 1}`}
                    className="w-full h-8 px-2.5 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
                    {...register(`simple_values.${index}.value`)}
                  />
                  {errors.simple_values?.[index]?.value && (
                    <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                      {errors.simple_values[index]?.value?.message}
                    </p>
                  )}
                </div>
                {simpleArray.fields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => simpleArray.remove(index)}
                    aria-label={`Remove value ${index + 1}`}
                    className="h-8 px-2 text-[#d91515] dark:text-[#ff6b6b] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] border border-[#d5dbdb] dark:border-[#414d5c] bg-white dark:bg-[#0f141a] rounded-[4px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {errors.simple_values?.message && (
              <p className="text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">{errors.simple_values.message}</p>
            )}
          </div>
        )}

        {/* MX Record Fields */}
        {recordType === "MX" && (
          <div className="space-y-2.5">
            {mxArray.fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-4 sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Priority
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={65535}
                    aria-label={`MX priority ${index + 1}`}
                    className="w-full h-8 px-2 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`mx_values.${index}.priority`)}
                  />
                </div>
                <div className="col-span-7 sm:col-span-8">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Mail server
                  </label>
                  <input
                    type="text"
                    placeholder="mail.example.com"
                    aria-label={`MX host ${index + 1}`}
                    className="w-full h-8 px-2.5 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`mx_values.${index}.host`)}
                  />
                  {errors.mx_values?.[index]?.host && (
                    <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                      {errors.mx_values[index]?.host?.message}
                    </p>
                  )}
                </div>
                <div className="col-span-1 pt-5">
                  {mxArray.fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => mxArray.remove(index)}
                      aria-label={`Remove MX ${index + 1}`}
                      className="h-8 w-full flex items-center justify-center text-[#d91515] dark:text-[#ff6b6b] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] border border-[#d5dbdb] dark:border-[#414d5c] bg-white dark:bg-[#0f141a] rounded-[4px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SRV Record Fields */}
        {recordType === "SRV" && (
          <div className="space-y-2.5">
            {srvArray.fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Priority
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={65535}
                    aria-label={`SRV priority ${index + 1}`}
                    className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`srv_values.${index}.priority`)}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Weight
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={65535}
                    aria-label={`SRV weight ${index + 1}`}
                    className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`srv_values.${index}.weight`)}
                  />
                </div>
                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Port
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={65535}
                    aria-label={`SRV port ${index + 1}`}
                    className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`srv_values.${index}.port`)}
                  />
                </div>
                <div className="col-span-11 sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Target host
                  </label>
                  <input
                    type="text"
                    placeholder="sip.example.com"
                    aria-label={`SRV target ${index + 1}`}
                    className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`srv_values.${index}.target`)}
                  />
                  {errors.srv_values?.[index]?.target && (
                    <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                      {errors.srv_values[index]?.target?.message}
                    </p>
                  )}
                </div>
                <div className="col-span-1 pt-5">
                  {srvArray.fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => srvArray.remove(index)}
                      aria-label={`Remove SRV ${index + 1}`}
                      className="h-8 w-full flex items-center justify-center text-[#d91515] dark:text-[#ff6b6b] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] border border-[#d5dbdb] dark:border-[#414d5c] bg-white dark:bg-[#0f141a] rounded-[4px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CAA Record Fields */}
        {recordType === "CAA" && (
          <div className="space-y-2.5">
            {caaArray.fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Flags
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={255}
                    aria-label={`CAA flags ${index + 1}`}
                    className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`caa_values.${index}.flags`)}
                  />
                </div>
                <div className="col-span-8 sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Tag
                  </label>
                  <select
                    aria-label={`CAA tag ${index + 1}`}
                    className="w-full h-8 px-2 text-xs bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`caa_values.${index}.tag`)}
                  >
                    <option value="issue">issue</option>
                    <option value="issuewild">issuewild</option>
                    <option value="iodef">iodef</option>
                  </select>
                </div>
                <div className="col-span-11 sm:col-span-6">
                  <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                    Value
                  </label>
                  <input
                    type="text"
                    placeholder="letsencrypt.org"
                    aria-label={`CAA value ${index + 1}`}
                    className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                    {...register(`caa_values.${index}.value`)}
                  />
                  {errors.caa_values?.[index]?.value && (
                    <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                      {errors.caa_values[index]?.value?.message}
                    </p>
                  )}
                </div>
                <div className="col-span-1 pt-5">
                  {caaArray.fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => caaArray.remove(index)}
                      aria-label={`Remove CAA ${index + 1}`}
                      className="h-8 w-full flex items-center justify-center text-[#d91515] dark:text-[#ff6b6b] hover:bg-[#fdf3f1] dark:hover:bg-[#2a1212] border border-[#d5dbdb] dark:border-[#414d5c] bg-white dark:bg-[#0f141a] rounded-[4px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {/* SOA Record Fields */}
        {recordType === "SOA" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                Primary name server (MNAME)
              </label>
              <input
                type="text"
                aria-label="SOA MNAME"
                className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                {...register("soa_values.mname")}
              />
              {errors.soa_values?.mname && (
                <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                  {errors.soa_values.mname.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                Responsible person (RNAME)
              </label>
              <input
                type="text"
                aria-label="SOA RNAME"
                className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                {...register("soa_values.rname")}
              />
              {errors.soa_values?.rname && (
                <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                  {errors.soa_values.rname.message}
                </p>
              )}
            </div>
            <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                  Serial
                </label>
                <input
                  type="number"
                  min={0}
                  aria-label="SOA Serial"
                  className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                  {...register("soa_values.serial")}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                  Refresh
                </label>
                <input
                  type="number"
                  min={0}
                  aria-label="SOA Refresh"
                  className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                  {...register("soa_values.refresh")}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                  Retry
                </label>
                <input
                  type="number"
                  min={0}
                  aria-label="SOA Retry"
                  className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                  {...register("soa_values.retry")}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                  Expire
                </label>
                <input
                  type="number"
                  min={0}
                  aria-label="SOA Expire"
                  className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                  {...register("soa_values.expire")}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#545b64] dark:text-[#aab7b8] mb-0.5">
                  Minimum TTL
                </label>
                <input
                  type="number"
                  min={0}
                  aria-label="SOA Minimum TTL"
                  className="w-full h-8 px-2 text-xs font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px]"
                  {...register("soa_values.minimum")}
                />
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {/* Routing Policy & Differentiator */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="dns-routing-policy"
            className="block text-[13px] font-semibold mb-1"
          >
            Routing policy <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">(Simulated)</span>
          </label>
          <select
            id="dns-routing-policy"
            className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
            {...register("routing_policy")}
          >
            {ROUTING_POLICIES.map((policy) => (
              <option key={policy} value={policy}>
                {policy} routing
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="dns-differentiator"
            className="block text-[13px] font-semibold mb-1"
          >
            Differentiator / Set ID <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">(optional)</span>
          </label>
          <input
            id="dns-differentiator"
            type="text"
            placeholder={routingPolicy === "Simple" ? "Used for non-simple policies" : "e.g., primary-eu or weight-80"}
            className="w-full h-8 px-2.5 text-[13px] bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
            {...register("differentiator")}
          />
          {errors.differentiator && (
            <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
              {errors.differentiator.message}
            </p>
          )}
        </div>
      </div>

      {/* Health Check & Protection Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="dns-health-check-id"
            className="block text-[13px] font-semibold mb-1"
          >
            Health check ID <span className="font-normal text-[#545b64] dark:text-[#aab7b8]">(optional)</span>
          </label>
          <input
            id="dns-health-check-id"
            type="text"
            placeholder="e.g., hc-0123456789abcdef0"
            className="w-full h-8 px-2.5 text-[13px] font-mono bg-white dark:bg-[#0f141a] border border-[#879596] dark:border-[#414d5c] rounded-[4px] focus:outline-none focus:border-[#0972d3]"
            {...register("health_check_id")}
          />
        </div>

        <div className="flex flex-col justify-end gap-2 pb-1">
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              id="dns-evaluate-target-health"
              type="checkbox"
              className="h-4 w-4 accent-[#0972d3]"
              {...register("evaluate_target_health")}
            />
            <span>Evaluate target health</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              id="dns-is-protected"
              type="checkbox"
              className="h-4 w-4 accent-[#0972d3]"
              {...register("is_protected")}
            />
            <span>Record protection (prevent accidental deletion)</span>
          </label>
        </div>
      </div>

      {initialRecord?.is_system && (
        <p className="text-[11px] text-[#8d5400] dark:text-[#ffad42] bg-[#fff8e6] dark:bg-[#2a200f] px-3 py-2 border border-[#f59e0b]/40 rounded-[4px]">
          This is a system-generated default record for the hosted zone. Keep record protection enabled unless you intentionally need to remove it.
        </p>
      )}

      <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8] bg-[#f2f3f3] dark:bg-[#0f141a] px-3 py-2 border border-[#d5dbdb] dark:border-[#2a3644] rounded-[4px]">
        Records saved here are stored in the application&apos;s SQLite database for simulation and are not published to public DNS servers.
      </p>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#eaeded] dark:border-[#2a3644]">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting}>
          {isEditing ? "Save record" : "Create record"}
        </Button>
      </div>
    </form>
  );
}
