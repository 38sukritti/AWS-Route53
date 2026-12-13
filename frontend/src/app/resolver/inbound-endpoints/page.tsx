import { Route53ConsoleCollectionView } from "@/components/common/Route53ConsoleCollectionView";

export default function InboundEndpointsPage() {
  return (
    <Route53ConsoleCollectionView
      breadcrumbParent="Resolver"
      breadcrumbParentHref="/resolver"
      title="Inbound endpoints"
      description="Manage Resolver inbound endpoints to forward DNS queries from on-premises networks into VPCs."
      createLabel="Create inbound endpoint"
      columns={[
        "ID",
        "Name",
        "Status",
        "Host VPC",
        "IP addresses",
        "Resolver Endpoint Type",
        "Endpoint Category",
        "Transmission protocols",
      ]}
      infoText="Inbound endpoints allow DNS queries from your on-premises network to reach Route 53 Resolver. This section mirrors the official Route 53 Resolver table layout in simulation mode."
    />
  );
}
