import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function ResolverRulesPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Resolver"
      breadcrumbParentHref="/resolver"
      title="Rules"
      description="Define conditional DNS forwarding rules for domain names queried inside VPCs."
      createLabel="Create rule"
      columns={["ID", "Name", "Rule type", "Domain name", "Target IP addresses", "Outbound endpoint", "Status"]}
      infoText="Forwarding rules specify domain names to forward via an outbound endpoint rather than resolving through public DNS."
    />
  );
}
