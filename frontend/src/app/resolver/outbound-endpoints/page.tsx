import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function OutboundEndpointsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Resolver"
      breadcrumbParentHref="/resolver"
      title="Outbound endpoints"
      description="Configure Resolver outbound endpoints to forward DNS queries from VPCs to external DNS resolvers."
      createLabel="Create outbound endpoint"
      columns={[
        "ID",
        "Name",
        "Status",
        "Host VPC",
        "IP addresses",
        "Resolver Endpoint Type",
        "Transmission protocols",
      ]}
      infoText="Outbound endpoints work together with Resolver forwarding rules to route queries from Amazon VPCs to on-premises DNS servers (simulated section)."
    />
  );
}
