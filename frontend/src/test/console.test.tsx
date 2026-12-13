import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/context/ToastContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { ToastContainer } from "@/components/common/Toast";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { HostedZoneForm } from "@/components/hosted-zones/HostedZoneForm";
import { HostedZoneTable } from "@/components/hosted-zones/HostedZoneTable";
import { DNSRecordForm } from "@/components/dns-records/DNSRecordForm";
import { DNSRecordTable } from "@/components/dns-records/DNSRecordTable";
import { BindImportModal } from "@/components/dns-records/BindImportModal";
import { CloudShellWorkspace } from "@/components/layout/CloudShellWorkspace";
import { ConsoleToCodeDrawer } from "@/components/layout/ConsoleToCodeDrawer";
import PublicLandingPage from "@/app/page";
import { HostedZone } from "@/types/hosted-zone";
import { DnsRecord } from "@/types/dns-record";
import { loginSchema, registerSchema } from "@/lib/validations";

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          {ui}
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

const sampleZones: HostedZone[] = [
  {
    zone_id: "Z0123456789ABCDEF",
    domain_name: "example-cloud.com",
    description: "Production zone",
    zone_type: "PUBLIC",
    vpc_id: null,
    vpc_region: null,
    record_count: 5,
    created_at: "2026-12-12T10:00:00Z",
    updated_at: "2026-12-12T10:00:00Z",
  },
  {
    zone_id: "Z0987654321FEDCBA",
    domain_name: "internal.corp.local",
    description: "Private VPC zone",
    zone_type: "PRIVATE",
    vpc_id: "vpc-0a1b2c3d4e5f67890",
    vpc_region: "us-east-1",
    record_count: 2,
    created_at: "2026-12-12T11:00:00Z",
    updated_at: "2026-12-12T11:00:00Z",
  },
];

const sampleRecords: DnsRecord[] = [
  {
    record_id: "rec_1",
    zone_id: "Z0123456789ABCDEF",
    record_name: "example-cloud.com",
    record_type: "A",
    ttl: 300,
    record_values: [{ value: "52.94.236.248" }],
    display_values: ["52.94.236.248"],
    routing_policy: "Simple",
    differentiator: "primary-us",
    is_alias: false,
    alias_target: "",
    health_check_id: "hc-0123456789abcdef0",
    evaluate_target_health: true,
    is_protected: false,
    is_system: false,
    created_at: "2026-12-12T10:00:00Z",
    updated_at: "2026-12-12T10:00:00Z",
  },
  {
    record_id: "rec_2",
    zone_id: "Z0123456789ABCDEF",
    record_name: "example-cloud.com",
    record_type: "SOA",
    ttl: 900,
    record_values: [
      {
        mname: "ns-101.awsdns-mock.net.",
        rname: "hostmaster.awsdns-mock.com.",
        serial: 1,
        refresh: 7200,
        retry: 900,
        expire: 1209600,
        minimum: 86400,
      },
    ],
    display_values: [
      "ns-101.awsdns-mock.net. hostmaster.awsdns-mock.com. 1 7200 900 1209600 86400",
    ],
    routing_policy: "Simple",
    differentiator: "",
    is_alias: false,
    alias_target: "",
    health_check_id: "",
    evaluate_target_health: false,
    is_protected: true,
    is_system: true,
    created_at: "2026-12-12T10:00:00Z",
    updated_at: "2026-12-12T10:00:00Z",
  },
];

describe("AWS Route 53 Console Components", () => {
  it("validates login and signup schemas", () => {
    const invalid = loginSchema.safeParse({ identifier: "", password: "", remember_me: false });
    expect(invalid.success).toBe(false);

    const valid = loginSchema.safeParse({
      identifier: "admin@route53console.local",
      password: "Password123!",
      remember_me: true,
    });
    expect(valid.success).toBe(true);

    const invalidSignup = registerSchema.safeParse({
      username: "ab",
      email: "bad-email",
      password: "short",
      confirm_password: "mismatch",
      remember_me: true,
    });
    expect(invalidSignup.success).toBe(false);

    const validSignup = registerSchema.safeParse({
      username: "sukritti_singla",
      email: "sukritti5106@gmail.com",
      password: "StrongPassword123",
      confirm_password: "StrongPassword123",
      remember_me: true,
    });
    expect(validSignup.success).toBe(true);
  });

  it("renders public Route 53 landing page with navigation, pricing notice, interactive accordions, and auth CTAs", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PublicLandingPage />);
    expect(screen.getByRole("heading", { level: 1, name: /amazon route 53/i })).toBeInTheDocument();
    expect(screen.getByTitle(/amazon route 53 overview video/i)).toBeInTheDocument();
    expect(screen.getByText(/informational reference pricing/i)).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /sign in/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /create account/i }).length).toBeGreaterThan(0);

    // Toggle Benefits accordion item
    await user.click(
      screen.getByRole("button", {
        name: /set up your dns routing in minutes/i,
      })
    );
    expect(
      screen.getByText(/using type-specific form validation, ttl presets/i)
    ).toBeInTheDocument();
  });

  it("validates and submits HostedZoneForm for public and private zones", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderWithProviders(
      <HostedZoneForm mode="create" onSubmit={onSubmit} onCancel={vi.fn()} />
    );

    await user.type(screen.getByLabelText(/domain name/i), "invalid_domain");
    await user.click(screen.getByRole("button", { name: /create hosted zone/i }));
    expect(await screen.findByText(/valid domain name/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /private hosted zone/i }));
    expect(screen.getByLabelText(/vpc id/i)).toBeInTheDocument();

    const domainInput = screen.getByLabelText(/domain name/i);
    await user.clear(domainInput);
    await user.type(domainInput, "corp.internal");
    await user.click(screen.getByRole("button", { name: /create hosted zone/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          domain_name: "corp.internal",
          zone_type: "PRIVATE",
        })
      );
    });
  });

  it("renders HostedZoneTable with search, filter, pagination, and bulk delete", async () => {
    const user = userEvent.setup();
    const onUpdateParams = vi.fn();
    const onBulkDelete = vi.fn();

    renderWithProviders(
      <HostedZoneTable
        items={sampleZones}
        total={15}
        totalPages={2}
        params={{ page: 1, page_size: 10, sort_by: "created_at", sort_order: "desc" }}
        isLoading={false}
        error={null}
        onUpdateParams={onUpdateParams}
        onRefresh={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onBulkDelete={onBulkDelete}
        onCreateClick={vi.fn()}
      />
    );

    expect(screen.getByText("example-cloud.com")).toBeInTheDocument();
    expect(screen.getAllByText("Standard").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Route 53").length).toBeGreaterThan(0);
    await user.selectOptions(screen.getByLabelText(/filter by zone type/i), "PRIVATE");
    expect(onUpdateParams).toHaveBeenCalledWith({ zone_type: "PRIVATE" });

    await user.click(screen.getByRole("checkbox", { name: /select example-cloud.com/i }));
    await user.click(screen.getByRole("button", { name: /delete selected \(1\)/i }));
    expect(onBulkDelete).toHaveBeenCalledWith(["Z0123456789ABCDEF"]);

    await user.click(screen.getByRole("button", { name: /next page/i }));
    expect(onUpdateParams).toHaveBeenCalledWith({ page: 2 });
  });

  it("adapts DNSRecordForm fields dynamically by record type and validates IPv4", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    renderWithProviders(
      <DNSRecordForm zoneDomain="example-cloud.com" onSubmit={onSubmit} onCancel={vi.fn()} />
    );

    await user.type(screen.getByLabelText(/record value 1/i), "999.0.0.1");
    await user.click(screen.getByRole("button", { name: /create record/i }));
    expect(await screen.findByText(/valid ipv4 address/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText(/record type/i), "SRV");
    expect(screen.getByLabelText(/srv priority 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/srv weight 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/srv port 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/srv target 1/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/record type/i), "CAA");
    expect(screen.getByLabelText(/caa flags 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/caa tag 1/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/caa value 1/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/record type/i), "SOA");
    expect(screen.getByLabelText(/soa mname/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/soa rname/i)).toBeInTheDocument();

    await user.click(screen.getByLabelText(/alias/i));
    expect(screen.getByLabelText(/alias target/i)).toBeInTheDocument();
  });

  it("renders 11-column DNSRecordTable, protection actions, BindImportModal, and ConfirmDialog", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onBulkTtl = vi.fn();
    const onManageProtection = vi.fn();
    const onImportClick = vi.fn();

    renderWithProviders(
      <>
        <DNSRecordTable
          items={sampleRecords}
          total={2}
          totalPages={1}
          params={{ page: 1, page_size: 25, sort_by: "record_name", sort_order: "asc" }}
          isLoading={false}
          error={null}
          onUpdateParams={vi.fn()}
          onRefresh={vi.fn()}
          onView={vi.fn()}
          onEdit={vi.fn()}
          onManageProtection={onManageProtection}
          onDelete={vi.fn()}
          onBulkDelete={vi.fn()}
          onBulkUpdateTtl={onBulkTtl}
          onImportClick={onImportClick}
          onCreateClick={vi.fn()}
        />
        <BindImportModal
          isOpen={true}
          onClose={vi.fn()}
          zoneId="Z0123456789ABCDEF"
          zoneDomain="example-cloud.com"
          onImported={vi.fn()}
        />
        <ConfirmDialog
          isOpen={true}
          onClose={vi.fn()}
          onConfirm={onConfirm}
          title="Delete hosted zone"
          description="Confirm removal"
          targetName="example-cloud.com"
          confirmLabel="Delete hosted zone"
        />
      </>
    );

    expect(screen.getByText("Records (2)")).toBeInTheDocument();
    expect(screen.getByText("52.94.236.248")).toBeInTheDocument();
    expect(screen.getByText("primary-us")).toBeInTheDocument();
    expect(screen.getByText("hc-0123456789abcdef0")).toBeInTheDocument();
    expect(screen.getByText("Protected")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: /select example-cloud\.com \(A\)/i }));
    await user.click(screen.getByRole("button", { name: /^manage record protection$/i }));
    expect(onManageProtection).toHaveBeenCalledWith(sampleRecords[0]);

    await user.click(screen.getByRole("checkbox", { name: /select example-cloud\.com \(SOA\)/i }));
    await user.click(screen.getByRole("button", { name: /set ttl \(2\)/i }));
    expect(onBulkTtl).toHaveBeenCalledWith(["rec_1", "rec_2"]);

    await user.click(screen.getByRole("button", { name: /import zone file/i }));
    expect(onImportClick).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/import bind zone file/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /delete hosted zone/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("supports CloudShell default Run command, multiple tabs, and Preferences modal", async () => {
    const user = userEvent.setup();
    renderWithProviders(<CloudShellWorkspace mode="drawer" onCloseDrawer={vi.fn()} />);

    // Open Preferences modal and change font size
    await user.click(screen.getByRole("button", { name: /cloudshell preferences/i }));
    expect(screen.getByRole("dialog", { name: /cloudshell preferences/i })).toBeInTheDocument();
    await user.click(screen.getByLabelText("Large"));
    await user.click(screen.getByRole("button", { name: /confirm/i }));
    expect(screen.queryByRole("dialog", { name: /cloudshell preferences/i })).not.toBeInTheDocument();

    // Add a second region tab
    await user.click(screen.getByRole("button", { name: /open new cloudshell tab/i }));
    expect(screen.getByText("us-west-2")).toBeInTheDocument();

    // Run button with empty input executes default command (`aws route53 list-hosted-zones`)
    await user.click(screen.getByRole("button", { name: /^run$/i }));
    await waitFor(() => {
      expect(screen.getByText("aws route53 list-hosted-zones")).toBeInTheDocument();
    });
  });

  it("switches ConsoleToCodeDrawer into live Recording in progress state", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ConsoleToCodeDrawer isOpen={true} onClose={vi.fn()} />);

    expect(screen.getByText(/generate code in 4 simple steps/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /start recording/i }));
    expect(screen.getByText(/recording in progress/i)).toBeInTheDocument();
    expect(screen.getByText(/review actions selected/i)).toBeInTheDocument();
  });
});
