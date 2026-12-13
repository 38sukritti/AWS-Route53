import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function TrafficPolicyRecordsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Traffic flow"
      breadcrumbParentHref="/traffic-policies"
      title="Policy records"
      description="View DNS policy records linking Hosted Zones to visual traffic policies."
      createLabel="Create policy record"
      columns={["Record name", "Hosted zone", "Policy name", "Policy version", "Type", "TTL"]}
      infoText="Policy records apply versioned Route 53 traffic policies directly to domains inside Hosted Zones (simulated section)."
    />
  );
}
