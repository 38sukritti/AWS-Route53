import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function CidrCollectionsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="IP-based routing"
      breadcrumbParentHref="/ip-routing/cidr-collections"
      title="CIDR collections"
      description="Organize IPv4 and IPv6 CIDR blocks for IP-based DNS routing policies."
      createLabel="Create CIDR collection"
      columns={["ID", "Name", "CIDR count", "Version", "Last updated"]}
      infoText="CIDR collections define client IP ranges used by Route 53 IP-based routing records (simulated section)."
    />
  );
}
