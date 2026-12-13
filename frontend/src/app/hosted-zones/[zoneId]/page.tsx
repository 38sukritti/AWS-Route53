"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Modal } from "@/components/common/Modal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { LoadingState } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { HostedZoneDetails } from "@/components/hosted-zones/HostedZoneDetails";
import { HostedZoneForm } from "@/components/hosted-zones/HostedZoneForm";
import { DNSRecordTable } from "@/components/dns-records/DNSRecordTable";
import { DNSRecordForm } from "@/components/dns-records/DNSRecordForm";
import { DNSRecordDetailsModal } from "@/components/dns-records/DNSRecordDetailsModal";
import { BindImportModal } from "@/components/dns-records/BindImportModal";
import { useDNSRecords } from "@/hooks/useDNSRecords";
import { useToast } from "@/context/ToastContext";
import { recordConsoleAction } from "@/lib/console-recorder";
import { formatUtcTimestamp } from "@/lib/utils";
import { ApiError } from "@/services/api";
import { dnsRecordsService } from "@/services/dns-records.service";
import { hostedZonesService } from "@/services/hosted-zones.service";
import { DnsRecord, DnsRecordCreatePayload } from "@/types/dns-record";
import { HostedZoneUpdatePayload } from "@/types/hosted-zone";

export default function HostedZoneDetailPage() {
  const params = useParams<{ zoneId: string }>();
  const zoneId = decodeURIComponent(params.zoneId);
  const router = useRouter();
  const { showToast } = useToast();

  const {
    zone,
    records,
    total,
    totalPages,
    params: queryParams,
    isLoadingZone,
    isLoadingRecords,
    error,
    updateParams,
    refreshAll,
    createRecord,
    updateRecord,
    updateRecordProtection,
    deleteRecord,
  } = useDNSRecords(zoneId);

  const [activeTab, setActiveTab] = useState<"records" | "details">("records");
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DnsRecord | null>(null);
  const [viewingRecord, setViewingRecord] = useState<DnsRecord | null>(null);
  const [protectingRecord, setProtectingRecord] = useState<DnsRecord | null>(null);
  const [isUpdatingProtection, setIsUpdatingProtection] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState<DnsRecord | null>(null);
  const [isDeletingRecord, setIsDeletingRecord] = useState(false);
  const [recordFormError, setRecordFormError] = useState<string | null>(null);

  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [bulkTtlIds, setBulkTtlIds] = useState<string[] | null>(null);
  const [bulkTtlValue, setBulkTtlValue] = useState("300");
  const [isBulkRunning, setIsBulkRunning] = useState(false);

  const [isEditZoneOpen, setIsEditZoneOpen] = useState(false);
  const [zoneFormError, setZoneFormError] = useState<string | null>(null);
  const [isDeleteZoneOpen, setIsDeleteZoneOpen] = useState(false);
  const [isDeletingZone, setIsDeletingZone] = useState(false);

  const handleSaveRecord = async (payload: DnsRecordCreatePayload) => {
    setRecordFormError(null);
    try {
      if (editingRecord) {
        const updated = await updateRecord(editingRecord.record_id, payload);
        recordConsoleAction({
          operation: "ChangeResourceRecordSets",
          type: "Write",
          region: zone?.vpc_region || "us-east-1",
          target: `${updated.record_name} (${updated.record_type})`,
          cliCommand: `aws route53 change-resource-record-sets --hosted-zone-id /hostedzone/${zoneId} --change-batch '{"Changes":[{"Action":"UPSERT","ResourceRecordSet":{"Name":"${updated.record_name}.","Type":"${updated.record_type}","TTL":${updated.ttl}}}]}'`,
          sdkSnippet: `await client.send(new ChangeResourceRecordSetsCommand({ HostedZoneId: "${zoneId}", ChangeBatch: { Changes: [{ Action: "UPSERT", ResourceRecordSet: { Name: "${updated.record_name}.", Type: "${updated.record_type}", TTL: ${updated.ttl} } }] } }));`,
          cfnSnippet: `  Record${updated.record_id.replace(/[^a-zA-Z0-9]/g, "")}:\n    Type: AWS::Route53::RecordSet\n    Properties:\n      HostedZoneId: "${zoneId}"\n      Name: "${updated.record_name}."\n      Type: "${updated.record_type}"\n      TTL: "${updated.ttl}"`,
        });
        setIsRecordModalOpen(false);
        setEditingRecord(null);
        showToast({
          title: "Record updated",
          message: `${updated.record_name} (${updated.record_type}) saved`,
          variant: "success",
        });
      } else {
        const created = await createRecord(payload);
        recordConsoleAction({
          operation: "ChangeResourceRecordSets",
          type: "Write",
          region: zone?.vpc_region || "us-east-1",
          target: `${created.record_name} (${created.record_type})`,
          cliCommand: `aws route53 change-resource-record-sets --hosted-zone-id /hostedzone/${zoneId} --change-batch '{"Changes":[{"Action":"CREATE","ResourceRecordSet":{"Name":"${created.record_name}.","Type":"${created.record_type}","TTL":${created.ttl}}}]}'`,
          sdkSnippet: `await client.send(new ChangeResourceRecordSetsCommand({ HostedZoneId: "${zoneId}", ChangeBatch: { Changes: [{ Action: "CREATE", ResourceRecordSet: { Name: "${created.record_name}.", Type: "${created.record_type}", TTL: ${created.ttl} } }] } }));`,
          cfnSnippet: `  Record${created.record_id.replace(/[^a-zA-Z0-9]/g, "")}:\n    Type: AWS::Route53::RecordSet\n    Properties:\n      HostedZoneId: "${zoneId}"\n      Name: "${created.record_name}."\n      Type: "${created.record_type}"\n      TTL: "${created.ttl}"`,
        });
        setIsRecordModalOpen(false);
        showToast({
          title: "Record created",
          message: `${created.record_name} (${created.record_type}) added`,
          variant: "success",
        });
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to save DNS record";
      setRecordFormError(msg);
      showToast({ title: "Record save failed", message: msg, variant: "error" });
    }
  };

  const handleDeleteRecord = async () => {
    if (!deletingRecord) return;
    setIsDeletingRecord(true);
    try {
      await deleteRecord(deletingRecord.record_id);
      recordConsoleAction({
        operation: "ChangeResourceRecordSets",
        type: "Write",
        region: zone?.vpc_region || "us-east-1",
        target: `DELETE ${deletingRecord.record_name} (${deletingRecord.record_type})`,
        cliCommand: `aws route53 change-resource-record-sets --hosted-zone-id /hostedzone/${zoneId} --change-batch '{"Changes":[{"Action":"DELETE","ResourceRecordSet":{"Name":"${deletingRecord.record_name}.","Type":"${deletingRecord.record_type}"}}]}'`,
        sdkSnippet: `await client.send(new ChangeResourceRecordSetsCommand({ HostedZoneId: "${zoneId}", ChangeBatch: { Changes: [{ Action: "DELETE", ResourceRecordSet: { Name: "${deletingRecord.record_name}.", Type: "${deletingRecord.record_type}" } }] } }));`,
        cfnSnippet: `  # Deleted record ${deletingRecord.record_name} (${deletingRecord.record_type})`,
      });
      showToast({
        title: "Record deleted",
        message: `${deletingRecord.record_name} (${deletingRecord.record_type}) removed`,
        variant: "success",
      });
      setDeletingRecord(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to delete DNS record";
      showToast({ title: "Deletion failed", message: msg, variant: "error" });
    } finally {
      setIsDeletingRecord(false);
    }
  };

  const handleConfirmProtection = async () => {
    if (!protectingRecord) return;
    setIsUpdatingProtection(true);
    const nextProtected = !protectingRecord.is_protected;
    try {
      const updated = await updateRecordProtection(protectingRecord.record_id, nextProtected);
      showToast({
        title: updated.is_protected ? "Record protection enabled" : "Record protection disabled",
        message: `${updated.record_name} (${updated.record_type}) is now ${updated.is_protected ? "protected" : "unprotected"}`,
        variant: "success",
      });
      setProtectingRecord(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to update record protection";
      showToast({ title: "Protection update failed", message: msg, variant: "error" });
    } finally {
      setIsUpdatingProtection(false);
    }
  };

  const handleConfirmBulkDeleteRecords = async () => {
    if (!bulkDeleteIds || bulkDeleteIds.length === 0) return;
    setIsBulkRunning(true);
    try {
      const res = await dnsRecordsService.bulkDelete(zoneId, bulkDeleteIds);
      await refreshAll();
      showToast({ title: "Bulk delete complete", message: res.message, variant: "success" });
      setBulkDeleteIds(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Bulk delete failed";
      showToast({ title: "Bulk deletion failed", message: msg, variant: "error" });
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleConfirmBulkTtl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkTtlIds || bulkTtlIds.length === 0) return;
    const ttlNum = Number(bulkTtlValue);
    if (!Number.isInteger(ttlNum) || ttlNum < 0) {
      showToast({ title: "Invalid TTL", message: "Enter a whole number >= 0", variant: "error" });
      return;
    }
    setIsBulkRunning(true);
    try {
      const res = await dnsRecordsService.bulkUpdateTtl(zoneId, bulkTtlIds, ttlNum);
      await refreshAll();
      showToast({ title: "Bulk TTL updated", message: res.message, variant: "success" });
      setBulkTtlIds(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Bulk TTL update failed";
      showToast({ title: "Bulk update failed", message: msg, variant: "error" });
    } finally {
      setIsBulkRunning(false);
    }
  };

  const handleUpdateZone = async (payload: HostedZoneUpdatePayload) => {
    setZoneFormError(null);
    try {
      await hostedZonesService.update(zoneId, payload);
      await refreshAll();
      setIsEditZoneOpen(false);
      showToast({
        title: "Hosted zone updated",
        message: "Zone configuration saved",
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to update hosted zone";
      setZoneFormError(msg);
      showToast({ title: "Update failed", message: msg, variant: "error" });
    }
  };

  const handleDeleteZone = async () => {
    setIsDeletingZone(true);
    try {
      await hostedZonesService.remove(zoneId);
      showToast({
        title: "Hosted zone deleted",
        message: `${zone?.domain_name || zoneId} deleted`,
        variant: "success",
      });
      router.replace("/hosted-zones");
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to delete hosted zone";
      showToast({ title: "Deletion failed", message: msg, variant: "error" });
      setIsDeletingZone(false);
    }
  };

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "Hosted zones", href: "/hosted-zones" },
          { label: zone ? zone.domain_name : zoneId },
        ]}
      />

      {isLoadingZone ? (
        <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px]">
          <LoadingState label="Loading hosted zone details..." />
        </div>
      ) : !zone ? (
        <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-8 text-center space-y-3">
          <h1 className="text-base font-bold text-[#d91515] dark:text-[#ff6b6b]">
            {error || "Hosted zone not found or access denied"}
          </h1>
          <Link href="/hosted-zones">
            <Button variant="secondary">Back to Hosted zones</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <HostedZoneDetails
            zone={zone}
            onEdit={() => {
              setZoneFormError(null);
              setIsEditZoneOpen(true);
            }}
            onDelete={() => setIsDeleteZoneOpen(true)}
          />

          <div className="border-b border-[#d5dbdb] dark:border-[#2a3644] flex items-center gap-6 px-1">
            <button
              type="button"
              onClick={() => setActiveTab("records")}
              className={`py-2.5 text-[13px] font-semibold border-b-2 transition-colors ${
                activeTab === "records"
                  ? "border-[#0972d3] dark:border-[#539fe5] text-[#0972d3] dark:text-[#539fe5]"
                  : "border-transparent text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white"
              }`}
            >
              Records ({zone.record_count})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("details")}
              className={`py-2.5 text-[13px] font-semibold border-b-2 transition-colors ${
                activeTab === "details"
                  ? "border-[#0972d3] dark:border-[#539fe5] text-[#0972d3] dark:text-[#539fe5]"
                  : "border-transparent text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white"
              }`}
            >
              Hosted zone details
            </button>
          </div>

          {activeTab === "records" ? (
            <DNSRecordTable
              items={records}
              total={total}
              totalPages={totalPages}
              params={queryParams}
              isLoading={isLoadingRecords}
              error={error}
              onUpdateParams={updateParams}
              onRefresh={refreshAll}
              onView={(rec) => setViewingRecord(rec)}
              onEdit={(rec) => {
                setRecordFormError(null);
                setEditingRecord(rec);
                setIsRecordModalOpen(true);
              }}
              onManageProtection={(rec) => setProtectingRecord(rec)}
              onDelete={(rec) => setDeletingRecord(rec)}
              onBulkDelete={(ids) => setBulkDeleteIds(ids)}
              onBulkUpdateTtl={(ids) => {
                setBulkTtlValue("300");
                setBulkTtlIds(ids);
              }}
              onImportClick={() => setIsImportModalOpen(true)}
              onCreateClick={() => {
                setRecordFormError(null);
                setEditingRecord(null);
                setIsRecordModalOpen(true);
              }}
            />
          ) : (
            <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Domain name</span>
                <span className="font-semibold">{zone.domain_name}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Hosted zone ID</span>
                <span className="font-mono">{zone.zone_id}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Type</span>
                <span>{zone.zone_type}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Description</span>
                <span>{zone.description || "-"}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Created</span>
                <span>{formatUtcTimestamp(zone.created_at)}</span>
              </div>
              <div>
                <span className="text-xs text-[#545b64] dark:text-[#aab7b8] block">Last updated</span>
                <span>{formatUtcTimestamp(zone.updated_at)}</span>
              </div>
            </div>
          )}

          <Modal
            isOpen={isRecordModalOpen}
            onClose={() => {
              setIsRecordModalOpen(false);
              setEditingRecord(null);
            }}
            title={editingRecord ? "Edit record" : "Create record"}
            subtitle={`Hosted zone: ${zone.domain_name} (${zone.zone_id})`}
            maxWidthClass="max-w-2xl"
          >
            <DNSRecordForm
              zoneDomain={zone.domain_name}
              initialRecord={editingRecord}
              onSubmit={handleSaveRecord}
              onCancel={() => {
                setIsRecordModalOpen(false);
                setEditingRecord(null);
              }}
              serverError={recordFormError}
            />
          </Modal>

          <BindImportModal
            isOpen={isImportModalOpen}
            onClose={() => setIsImportModalOpen(false)}
            zoneId={zone.zone_id}
            zoneDomain={zone.domain_name}
            onImported={async (summary) => {
              await refreshAll();
              showToast({
                title: "BIND import complete",
                message: summary,
                variant: "success",
              });
            }}
          />

          <DNSRecordDetailsModal
            record={viewingRecord}
            onClose={() => setViewingRecord(null)}
            onManageProtection={(rec) => setProtectingRecord(rec)}
            onEdit={(rec) => {
              setRecordFormError(null);
              setEditingRecord(rec);
              setIsRecordModalOpen(true);
            }}
          />

          <ConfirmDialog
            isOpen={Boolean(protectingRecord)}
            onClose={() => setProtectingRecord(null)}
            onConfirm={handleConfirmProtection}
            title={
              protectingRecord?.is_protected
                ? "Disable record protection"
                : "Enable record protection"
            }
            description={
              protectingRecord?.is_protected
                ? protectingRecord.is_system
                  ? "This is a system-generated default record. Disabling record protection allows this record to be deleted."
                  : "Disabling record protection allows this record to be deleted."
                : "Enabling record protection prevents accidental deletion of this DNS record until protection is disabled."
            }
            targetName={
              protectingRecord
                ? `${protectingRecord.record_name} [${protectingRecord.record_type}]`
                : undefined
            }
            confirmLabel={
              protectingRecord?.is_protected ? "Disable protection" : "Enable protection"
            }
            isLoading={isUpdatingProtection}
          />

          <ConfirmDialog
            isOpen={Boolean(deletingRecord)}
            onClose={() => setDeletingRecord(null)}
            onConfirm={handleDeleteRecord}
            title="Delete DNS record"
            description={
              deletingRecord?.is_protected
                ? "Record protection is enabled for this record. Confirming will be rejected unless protection is disabled first."
                : "Are you sure you want to delete this DNS record from the hosted zone?"
            }
            targetName={
              deletingRecord
                ? `${deletingRecord.record_name} [${deletingRecord.record_type}]`
                : undefined
            }
            confirmLabel="Delete record"
            isLoading={isDeletingRecord}
          />

          <ConfirmDialog
            isOpen={Boolean(bulkDeleteIds)}
            onClose={() => setBulkDeleteIds(null)}
            onConfirm={handleConfirmBulkDeleteRecords}
            title="Bulk delete DNS records"
            description={`Delete ${bulkDeleteIds?.length || 0} selected DNS record(s) from ${zone.domain_name}? This cannot be undone.`}
            confirmLabel={`Delete ${bulkDeleteIds?.length || 0} record(s)`}
            isLoading={isBulkRunning}
          />

          <Modal
            isOpen={Boolean(bulkTtlIds)}
            onClose={() => setBulkTtlIds(null)}
            title="Bulk update TTL"
            subtitle={`Updating ${bulkTtlIds?.length || 0} selected record(s)`}
            maxWidthClass="max-w-sm"
          >
            <form onSubmit={handleConfirmBulkTtl} className="space-y-4">
              <Input
                label="New TTL (seconds)"
                type="number"
                min={0}
                value={bulkTtlValue}
                onChange={(e) => setBulkTtlValue(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
                <Button variant="secondary" onClick={() => setBulkTtlIds(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={isBulkRunning}>
                  Apply TTL
                </Button>
              </div>
            </form>
          </Modal>

          <Modal
            isOpen={isEditZoneOpen}
            onClose={() => setIsEditZoneOpen(false)}
            title="Edit hosted zone"
          >
            <HostedZoneForm
              mode="edit"
              initialZone={zone}
              onSubmit={handleUpdateZone}
              onCancel={() => setIsEditZoneOpen(false)}
              serverError={zoneFormError}
            />
          </Modal>

          <ConfirmDialog
            isOpen={isDeleteZoneOpen}
            onClose={() => setIsDeleteZoneOpen(false)}
            onConfirm={handleDeleteZone}
            title="Delete hosted zone"
            description="Deleting this hosted zone will remove the zone and all associated DNS records permanently."
            targetName={`${zone.domain_name} (${zone.zone_id})`}
            confirmLabel="Delete hosted zone"
            isLoading={isDeletingZone}
          />
        </div>
      )}
    </AppLayout>
  );
}
