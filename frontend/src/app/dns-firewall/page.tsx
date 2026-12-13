import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function DnsFirewallPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Route 53"
      breadcrumbParentHref="/dashboard"
      title="DNS Firewall"
      description="Create rule groups to filter and regulate outbound DNS traffic from your Amazon VPCs using blocklists and allowlists."
      createLabel="Create rule group"
      columns={["Rule group ID", "Name", "Status", "Rule count", "Owner"]}
      infoText="Route 53 Resolver DNS Firewall allows granular control over domains queried inside VPCs."
    />
  );
}
