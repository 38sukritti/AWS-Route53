import { ComingSoonView } from "@/components/common/ComingSoonView";

export default function TrafficPoliciesPage() {
  return (
    <ComingSoonView
      sectionTitle="Traffic policies"
      description="Create and manage visual routing trees combining weighted, latency, failover, and geolocation routing rules."
      plannedCapabilities={[
        "Visual traffic policy builder",
        "Versioned policy snapshots",
        "Weighted & latency-based routing rules",
        "Policy record association across hosted zones",
      ]}
    />
  );
}
