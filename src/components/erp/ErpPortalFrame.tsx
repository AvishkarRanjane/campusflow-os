import React from "react";
import { PortalShell, type ShellNavItem, type ShellSearchItem } from "@/components/shell/PortalShell";
import type { ErpRequestContext } from "@/lib/auth-helpers";

export function ErpPortalFrame({
  ctx,
  portalTitle,
  portalSubtitle,
  navItems,
  searchItems = [],
  notifications = [],
  headerExtra,
  children,
}: {
  ctx: ErpRequestContext;
  portalTitle: string;
  portalSubtitle: string;
  navItems: ShellNavItem[];
  searchItems?: ShellSearchItem[];
  notifications?: Array<{ id: string; title: string; time: string }>;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <PortalShell
      portalTitle={portalTitle}
      portalSubtitle={portalSubtitle}
      brandName={ctx.institution.name}
      brandColor={ctx.institution.primary_color || "#0F4C5C"}
      modeBadge={ctx.modeVocab.modeLabel}
      userName={ctx.userName}
      userRoleLabel={
        ctx.membership.office_workspace !== "NONE"
          ? `${ctx.membership.portal_role} • ${ctx.membership.office_workspace.replaceAll("_", " ")}`
          : ctx.membership.designation || ctx.membership.portal_role
      }
      navItems={navItems}
      searchItems={searchItems}
      notifications={notifications}
      statusFooterText={`${ctx.institution.deployment_type} Tenant (${ctx.institution.slug})`}
      licenseStatusLabel={ctx.license.message}
      helpHref="/help"
      loginRedirect="/app/login"
      headerExtra={headerExtra}
    >
      {children}
    </PortalShell>
  );
}
