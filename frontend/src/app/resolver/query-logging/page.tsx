import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function QueryLoggingPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Resolver"
      breadcrumbParentHref="/resolver"
      title="Query logging configurations"
      description="Configure simulated VPC DNS query log destinations."
      createLabel="Configure query logging"
      columns={["ID", "Name", "Destination", "VPC associations", "Status"]}
      infoText="Resolver query logging captures DNS queries originating inside associated VPCs (simulated section)."
    />
  );
}
