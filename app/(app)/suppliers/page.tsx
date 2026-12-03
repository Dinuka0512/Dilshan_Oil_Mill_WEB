"use client";

import { PageHeader } from "@/components/common/page-header";
import { SupplierAnalytics, SupplierList } from "@/components/suppliers/supplier-list";

export default function SuppliersPage() {
  return (
    <>
      <PageHeader
        title="Suppliers"
        description="Search, filter and rank suppliers by the products they supply"
      />

      <SupplierAnalytics />
      <SupplierList />
    </>
  );
}
