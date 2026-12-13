import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function ApplicationRecoveryControllerPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Route 53"
      breadcrumbParentHref="/dashboard"
      title="Application Recovery Controller"
      description="Coordinate failover across Availability Zones and AWS Regions using routing controls and readiness checks."
      createLabel="Create cluster"
      columns={["Cluster ARN", "Name", "Status", "Safety rules", "Control panels"]}
      infoText="Amazon Route 53 Application Recovery Controller coordinates DNS failover and application readiness checks across Regions."
    />
  );
}
