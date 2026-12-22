"use client";

import { Fragment, useId, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { isCurrent, NAV_GROUPS, type NavGroup } from "@/components/layout/nav-items";
import { AsideSlotProvider, CrumbSlotProvider, TitleSlotProvider } from "@/components/layout/PageTitle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { signOut } from "@/features/auth/actions";
import { useSession } from "@/features/auth/use-session";

export function AppShell({ children }: { children: ReactNode }) {
  const [titleSlot, setTitleSlot] = useState<HTMLElement | null>(null);
  const [crumbSlot, setCrumbSlot] = useState<HTMLElement | null>(null);
  const [asideSlot, setAsideSlot] = useState<HTMLElement | null>(null);

  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        {/* Held to the window, so a screen scrolls under the top bar and a table can fill what is left. */}
        <SidebarInset className="h-svh min-w-0">
          <TopBar titleSlotRef={setTitleSlot} />
          <Breadcrumbs currentSlotRef={setCrumbSlot} asideSlotRef={setAsideSlot} />
          <div data-slot="page-content" className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
            <TitleSlotProvider value={titleSlot}>
              <CrumbSlotProvider value={crumbSlot}>
                <AsideSlotProvider value={asideSlot}>{children}</AsideSlotProvider>
              </CrumbSlotProvider>
            </TitleSlotProvider>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function AppSidebar() {
  const { user, can } = useSession();
  const [leaving, startLeaving] = useTransition();

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.permission)),
  })).filter((group) => group.items.length > 0);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex-row items-center justify-between">
        <Link
          href="/"
          className="flex min-h-8 items-center truncate px-2 font-semibold group-data-[collapsible=icon]:hidden"
        >
          wa-system
        </Link>
        <SidebarTrigger className="size-8" />
      </SidebarHeader>

      {/* Folded, the icons still scroll: a short window must not cut the last ones off. */}
      <SidebarContent className="group-data-[collapsible=icon]:overflow-y-auto">
        {groups.map((group, index) => (
          <Fragment key={group.label}>
            {/* Folded, the titles are gone and the line is what tells the groups apart. */}
            {index > 0 ? (
              <SidebarSeparator className="hidden data-horizontal:w-auto group-data-[collapsible=icon]:block" />
            ) : null}
            <SidebarNavGroup group={group} />
          </Fragment>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <span className="truncate px-2 text-sm group-data-[collapsible=icon]:hidden">{user.name}</span>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              tooltip="Sair"
              disabled={leaving}
              onClick={() => startLeaving(() => signOut())}
            >
              <LogOut />
              <span>Sair</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarNavGroup({ group }: { group: NavGroup }) {
  const pathname = usePathname();
  const labelId = useId();

  return (
    <SidebarGroup role="group" aria-labelledby={labelId}>
      {/* Folded, the title is only transparent and lies over the icon above it: it must not take its clicks. */}
      <SidebarGroupLabel id={labelId} className="pointer-events-none">
        {group.label}
      </SidebarGroupLabel>
      <SidebarMenu className="gap-1">
        {group.items.map((item) => (
          <SidebarMenuItem key={item.to}>
            <SidebarMenuButton
              render={<Link href={item.to} aria-current={isCurrent(pathname, item.to) ? "page" : undefined} />}
              tooltip={item.label}
              className={`aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground`}
            >
              <item.icon />
              <span>{item.label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

/**
 * Stays pinned while the screen scrolls, so the operator never loses the title of
 * where they are. Screen-wide affordances, such as notifications, belong on its
 * right end.
 */
function TopBar({ titleSlotRef }: { titleSlotRef: (element: HTMLElement | null) => void }) {
  const { isMobile } = useSidebar();

  return (
    <header
      data-slot="top-bar"
      className="sticky top-0 z-10 flex min-h-14 items-center gap-2 border-b bg-background px-4"
    >
      {/*
        On a phone the menu lives off-canvas, so this is the only way to call it back.
        On wider screens the menu's own header carries the toggle.
      */}
      {isMobile ? <SidebarTrigger className="-ml-2 size-8" /> : null}
      <div ref={titleSlotRef} className="min-w-0 flex-1" />
    </header>
  );
}
