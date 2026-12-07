import React from "react";
import { PortalLoginForm } from "@/components/auth/PortalLoginForm";

export default function SellerLoginPage() {
  return (
    <PortalLoginForm
      title="CampusFlow Seller Control Panel"
      subtitle="Private business control centre for evaluating institutional requests, issuing quotations, minting licenses, managing deployments, and updating the commercial CMS."
      redirectTo="/seller/dashboard"
      presets={[
        {
          label: "Vikramaditya Kulkarni",
          roleTag: "Platform Owner (SELLER_OWNER)",
          email: "seller@campusflow.in",
        },
        {
          label: "Ananya Sharma",
          roleTag: "Seller Operations (SELLER_OPS)",
          email: "ops@campusflow.in",
        },
      ]}
    />
  );
}
