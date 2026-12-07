import React from "react";
import { PortalLoginForm } from "@/components/auth/PortalLoginForm";

export default function CustomerAccountLoginPage() {
  return (
    <PortalLoginForm
      title="Customer Account Portal"
      subtitle="Track your CampusFlow evaluation status, review quotations, sign agreements, manage licenses, and open support tickets."
      redirectTo="/account/dashboard"
      registerHref="/account/register"
      presets={[
        {
          label: "Nalanda Junior & Degree College",
          roleTag: "Customer Applicant (CF-REQ-2026-001)",
          email: "director@nalanda-academy.edu.in",
        },
      ]}
    />
  );
}
