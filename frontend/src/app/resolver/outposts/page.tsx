import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function ResolverOutpostsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Resolver"
      breadcrumbParentHref="/resolver"
      title="Outposts"
      description="View Resolver endpoints provisioned on simulated AWS Outposts."
      createLabel="Create Outpost resolver"
      columns={["Outpost ID", "Resolver ID", "Instance count", "Preferred IP", "Status"]}
      infoText="Route 53 Resolver on AWS Outposts keeps local DNS resolution operational on-premises (simulated section)."
    />
  );
}
