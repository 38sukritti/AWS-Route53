import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function SharedDnsViewsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Global Resolver"
      breadcrumbParentHref="/global-resolver/resolvers"
      title="Shared DNS views"
      description="Review DNS views shared across accounts and organizations (simulated)."
      createLabel="Create DNS view"
      columns={["View ID", "Name", "Owner account", "Resource share", "Status"]}
      infoText="Shared DNS views represent cross-account private DNS visibility rules (simulated section)."
    />
  );
}
