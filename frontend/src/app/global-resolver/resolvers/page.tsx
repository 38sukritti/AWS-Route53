import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function GlobalResolversPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Global Resolver"
      breadcrumbParentHref="/global-resolver/resolvers"
      title="Global resolvers"
      description="Manage globally distributed DNS resolver endpoints and DNS views (simulated)."
      createLabel="Create global resolver"
      columns={["ID", "Name", "Status", "Regions", "Firewall rule group", "Created"]}
      infoText="Route 53 Global Resolver mirrors the console section for global DNS routing controls in simulation mode."
    />
  );
}
