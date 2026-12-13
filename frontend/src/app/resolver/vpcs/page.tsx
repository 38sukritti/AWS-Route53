import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function ResolverVpcsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Resolver"
      breadcrumbParentHref="/resolver"
      title="VPCs"
      description="Inspect VPC DNS resolution settings and associate Private Hosted Zones."
      createLabel="Associate VPC"
      columns={["VPC ID", "Name", "DNS resolution", "DNS hostnames", "Autodefined rules", "Status"]}
      infoText="VPC Resolver configuration is simulated for AWS Route 53 Console navigation parity. Associate simulated VPC IDs when creating Private Hosted Zones."
    />
  );
}
