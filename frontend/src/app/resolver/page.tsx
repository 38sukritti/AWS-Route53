import { ComingSoonView } from "@/components/common/ComingSoonView";

export default function ResolverPage() {
  return (
    <ComingSoonView
      sectionTitle="Route 53 Resolver"
      description="Manage inbound and outbound VPC DNS resolver endpoints and forwarding rules for hybrid cloud networks."
      plannedCapabilities={[
        "Inbound & outbound VPC resolver endpoints",
        "Conditional DNS forwarding rules",
        "VPC DNS query logging configuration",
        "Cross-account rule sharing",
      ]}
    />
  );
}
