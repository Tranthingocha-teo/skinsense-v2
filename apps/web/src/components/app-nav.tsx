"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarFooter } from "@/components/ui/sidebar";

const ITEMS = [
  { label: "Hôm nay", path: "", icon: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" /> },
  { label: "Soi da", path: "/capture", icon: <><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7l1.6-2.5h4.8L16 7"/><circle cx="12" cy="13.2" r="3.4"/></> },
  { label: "Xu hướng", path: "/trends", icon: <path d="M4 16l5-5 4 3 7-7M15 7h5v5" /> },
  { label: "Cửa hàng", path: "/products", direct: true, icon: <><path d="M3 9h18l-1.5-5h-15z"/><path d="M5 9v11h14V9M9 20v-6h6v6"/><path d="M3 9c0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0 0 2 3 2 3 0"/></> },
  { label: "Giỏ hàng", path: "/shop/cart", direct: true, icon: <><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M2 3h2l2.5 12h12l2-9H5"/></> },
  { label: "Tôi", path: "/settings", icon: <><circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/></> },
] as const;

const DEMO_PATHS = ["", "/trends", "/routine", "/history"];
export function useAppHref() {
  const demo = usePathname()?.startsWith("/demo");
  return (path: string) => !demo ? `/app${path}` : DEMO_PATHS.includes(path) || path.startsWith("/spots/") || path.startsWith("/photos/") ? `/demo${path}` : "/#cta";
}

function NavIcon({ size, children }: { size: number; children: ReactNode }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>;
}

function DesktopNav() {
  const pathname = usePathname();
  const appHref = useAppHref();
  return (
    <Sidebar collapsible="none" className="skinsense-sidebar sticky top-0 hidden h-svh gap-7 border-r px-4 py-6 md:flex">
      <SidebarHeader className="px-3 p-0 font-display text-[28px] font-medium leading-tight text-[#20352F]">SkinSense</SidebarHeader>
      <SidebarContent>
        <nav aria-label="Điều hướng chính">
          <SidebarMenu className="gap-2">
            {ITEMS.map((item) => {
              const href = "direct" in item && item.direct ? item.path : appHref(item.path);
              const active = item.path === "" ? pathname === href || pathname?.startsWith(`${href}/routine`) : pathname === href || pathname?.startsWith(`${href}/`);
              return <SidebarMenuItem key={item.path}>
                <SidebarMenuButton asChild isActive={active} className="min-h-12 gap-3 rounded-2xl px-3 text-[15px] text-[#59645F] data-active:bg-[#E3EFE9] data-active:font-semibold data-active:text-[#245C50] [&_svg]:size-[23px]">
                  <Link href={href} aria-current={active ? "page" : undefined}><NavIcon size={23}>{item.icon}</NavIcon><span>{item.label}</span></Link>
                </SidebarMenuButton>
              </SidebarMenuItem>;
            })}
          </SidebarMenu>
        </nav>
      </SidebarContent>
      <SidebarFooter className="border-t border-[#D2DED8] p-0 pt-4">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2 text-[#34443D]">
          <span className="grid size-10 place-items-center rounded-full bg-[#DDECE5] font-semibold text-[#245C50]">S</span>
          <span className="min-w-0"><span className="block text-sm font-semibold">Tài khoản</span><span className="block text-xs text-[#7A8580]">SkinSense</span></span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function PhoneTabs() {
  const pathname = usePathname();
  const appHref = useAppHref();
  const items = ITEMS.filter((item) => ["", "/capture", "/trends", "/settings"].includes(item.path));
  return <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-20 border-t border-[#D2DED8] bg-[#FBFCF8]/95 pb-1.5 backdrop-blur-xl md:hidden"><ul className="grid h-[66px] grid-cols-4">{items.map((item) => { const href = appHref(item.path); const active = pathname === href || pathname?.startsWith(`${href}/`); return <li key={item.path}><Link href={href} aria-current={active ? "page" : undefined} className="flex h-full flex-col items-center justify-center gap-1 text-[11px] text-[#69746E] aria-[current=page]:font-semibold aria-[current=page]:text-[#245C50]"><NavIcon size={22}>{item.icon}</NavIcon>{item.label}</Link></li>; })}</ul></nav>;
}

export function AppShell({ children }: { children: ReactNode }) {
  return <SidebarProvider className="flex-1 flex-col md:flex-row" style={{ "--sidebar-width": "248px" } as CSSProperties}><DesktopNav/><div className="flex min-w-0 flex-1 flex-col pb-[72px] md:pb-0">{children}</div><PhoneTabs/></SidebarProvider>;
}
