import { ComingSoonView } from "@/components/common/ComingSoonView";

export default function ProfilesPage() {
  return (
    <ComingSoonView
      sectionTitle="Route 53 Profiles"
      description="Standardize DNS Firewall rules, private hosted zone associations, and Resolver rules across multiple VPCs."
      plannedCapabilities={[
        "Reusable DNS configuration profiles",
        "Private hosted zone & Resolver rule bundles",
        "DNS Firewall domain list enforcement",
        "Multi-VPC profile association",
      ]}
    />
  );
}
