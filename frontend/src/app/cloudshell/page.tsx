"use client";

import React from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CloudShellWorkspace } from "@/components/layout/CloudShellWorkspace";

export default function CloudShellPage() {
  return (
    <AppLayout>
      <Breadcrumbs
        items={[
          { label: "Route 53", href: "/dashboard" },
          { label: "AWS CloudShell" },
        ]}
      />
      <CloudShellWorkspace mode="page" />
    </AppLayout>
  );
}
