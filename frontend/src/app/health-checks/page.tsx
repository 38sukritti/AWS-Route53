import { ComingSoonView } from "@/components/common/ComingSoonView";

export default function HealthChecksPage() {
  return (
    <ComingSoonView
      sectionTitle="Health checks"
      description="Monitor endpoint availability over HTTP, HTTPS, or TCP and integrate automated DNS failover."
      plannedCapabilities={[
        "HTTP/HTTPS/TCP endpoint health monitors",
        "Calculated parent health checks",
        "CloudWatch alarm integration (simulated)",
        "Automatic failover record triggers",
      ]}
    />
  );
}
