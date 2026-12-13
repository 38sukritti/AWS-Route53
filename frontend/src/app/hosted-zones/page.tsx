"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Modal } from "@/components/common/Modal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { LoadingState } from "@/components/common/Loading";
import { HostedZoneTable } from "@/components/hosted-zones/HostedZoneTable";
import { HostedZoneForm } from "@/components/hosted-zones/HostedZoneForm";
import { useHostedZones } from "@/hooks/useHostedZones";
import { useToast } from "@/context/ToastContext";
import { recordConsoleAction } from "@/lib/console-recorder";
import { ApiError } from "@/services/api";
import { hostedZonesService } from "@/services/hosted-zones.service";
import {
  HostedZone,
  HostedZoneCreatePayload,
  HostedZoneUpdatePayload,
} from "@/types/hosted-zone";

function HostedZonesContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const { showToast } = useToast();

  const {
    items,
    total,
    totalPages,
    params,
    isLoading,
    error,
    updateParams,
    refresh,
    createZone,
    updateZone,
    deleteZone,
  } = useHostedZones({ search: initialSearch });

  useEffect(() => {
    const q = searchParams.get("search") || "";
    if (q !== (params.search || "")) {
      updateParams({ search: q, page: 1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<HostedZone | null>(null);
  const [deletingZone, setDeletingZone] = useState<HostedZone | null>(null);
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  const handleCreate = async (payload: HostedZoneCreatePayload) => {
    setFormServerError(null);
    try {
      const created = await createZone(payload);
      recordConsoleAction({
        operation: "CreateHostedZone",
        type: "Write",
        region: created.vpc_region || "us-east-1",
        target: created.domain_name,
        cliCommand: `aws route53 create-hosted-zone --name ${created.domain_name} --caller-reference "z-${created.zone_id}"`,
        sdkSnippet: `await client.send(new CreateHostedZoneCommand({ Name: "${created.domain_name}", CallerReference: "${created.zone_id}" }));`,
        cfnSnippet: `  HostedZone${created.zone_id.replace(/[^a-zA-Z0-9]/g, "")}:\n    Type: AWS::Route53::HostedZone\n    Properties:\n      Name: "${created.domain_name}."`,
      });
      setIsCreateOpen(false);
      showToast({
        title: "Hosted zone created",
        message: `${created.domain_name} (${created.zone_id}) is ready`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to create hosted zone";
      setFormServerError(msg);
      showToast({ title: "Creation failed", message: msg, variant: "error" });
    }
  };

  const handleEdit = async (payload: HostedZoneUpdatePayload) => {
    if (!editingZone) return;
    setFormServerError(null);
    try {
      const updated = await updateZone(editingZone.zone_id, payload);
      recordConsoleAction({
        operation: "UpdateHostedZoneComment",
        type: "Write",
        region: updated.vpc_region || "us-east-1",
        target: updated.domain_name,
        cliCommand: `aws route53 update-hosted-zone-comment --id /hostedzone/${updated.zone_id} --comment "${updated.description || ""}"`,
        sdkSnippet: `await client.send(new UpdateHostedZoneCommentCommand({ Id: "${updated.zone_id}", Comment: "${updated.description || ""}" }));`,
        cfnSnippet: `  # Updated HostedZone ${updated.zone_id}`,
      });
      setEditingZone(null);
      showToast({
        title: "Hosted zone updated",
        message: `Saved changes for ${updated.domain_name}`,
        variant: "success",
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to update hosted zone";
      setFormServerError(msg);
      showToast({ title: "Update failed", message: msg, variant: "error" });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingZone) return;
    setIsDeleting(true);
    try {
      await deleteZone(deletingZone.zone_id);
      recordConsoleAction({
        operation: "DeleteHostedZone",
        type: "Write",
        region: deletingZone.vpc_region || "us-east-1",
        target: deletingZone.domain_name,
        cliCommand: `aws route53 delete-hosted-zone --id /hostedzone/${deletingZone.zone_id}`,
        sdkSnippet: `await client.send(new DeleteHostedZoneCommand({ Id: "${deletingZone.zone_id}" }));`,
        cfnSnippet: `  # Deleted HostedZone ${deletingZone.zone_id}`,
      });
      showToast({
        title: "Hosted zone deleted",
        message: `${deletingZone.domain_name} and all associated records were deleted`,
        variant: "success",
      });
      setDeletingZone(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to delete hosted zone";
      showToast({ title: "Deletion failed", message: msg, variant: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!bulkDeleteIds || bulkDeleteIds.length === 0) return;
    setIsDeleting(true);
    try {
      const res = await hostedZonesService.bulkDelete(bulkDeleteIds);
      await refresh();
      showToast({
        title: "Bulk delete complete",
        message: res.message,
        variant: "success",
      });
      setBulkDeleteIds(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Bulk delete failed";
      showToast({ title: "Bulk deletion failed", message: msg, variant: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "Hosted zones" },
        ]}
      />

      <div className="mb-4">
        <h1 className="text-xl font-bold">Hosted zones</h1>
        <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-0.5">
          A hosted zone is a container for records, and records contain information about how you want to route traffic for a specific domain.
        </p>
      </div>

      <HostedZoneTable
        items={items}
        total={total}
        totalPages={totalPages}
        params={params}
        isLoading={isLoading}
        error={error}
        onUpdateParams={updateParams}
        onRefresh={refresh}
        onEdit={(zone) => {
          setFormServerError(null);
          setEditingZone(zone);
        }}
        onDelete={(zone) => setDeletingZone(zone)}
        onBulkDelete={(ids) => setBulkDeleteIds(ids)}
        onCreateClick={() => {
          setFormServerError(null);
          setIsCreateOpen(true);
        }}
      />

      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create hosted zone"
        subtitle="Configure a new public or private DNS container"
      >
        <HostedZoneForm
          mode="create"
          onSubmit={handleCreate}
          onCancel={() => setIsCreateOpen(false)}
          serverError={formServerError}
        />
      </Modal>

      <Modal
        isOpen={Boolean(editingZone)}
        onClose={() => setEditingZone(null)}
        title="Edit hosted zone"
        subtitle="Update hosted zone description and configuration"
      >
        {editingZone && (
          <HostedZoneForm
            mode="edit"
            initialZone={editingZone}
            onSubmit={handleEdit}
            onCancel={() => setEditingZone(null)}
            serverError={formServerError}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingZone)}
        onClose={() => setDeletingZone(null)}
        onConfirm={handleConfirmDelete}
        title="Delete hosted zone"
        description="Deleting this hosted zone will permanently remove the zone and all DNS records inside it. This action cannot be undone."
        targetName={deletingZone ? `${deletingZone.domain_name} (${deletingZone.zone_id})` : undefined}
        confirmLabel="Delete hosted zone"
        isLoading={isDeleting}
      />

      <ConfirmDialog
        isOpen={Boolean(bulkDeleteIds)}
        onClose={() => setBulkDeleteIds(null)}
        onConfirm={handleConfirmBulkDelete}
        title="Bulk delete hosted zones"
        description={`You are about to permanently delete ${bulkDeleteIds?.length || 0} selected hosted zone(s) and all DNS records inside them. This cannot be undone.`}
        targetName={bulkDeleteIds ? bulkDeleteIds.join(", ") : undefined}
        confirmLabel={`Delete ${bulkDeleteIds?.length || 0} zone(s)`}
        isLoading={isDeleting}
      />
    </AppLayout>
  );
}

export default function HostedZonesPage() {
  return (
    <Suspense
      fallback={
        <AppLayout>
          <LoadingState label="Loading hosted zones..." />
        </AppLayout>
      }
    >
      <HostedZonesContent />
    </Suspense>
  );
}
