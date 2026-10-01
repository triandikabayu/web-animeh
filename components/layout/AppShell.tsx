"use client";

import { useState } from "react";
import { Header } from "./Header";
import { DrawerNav } from "./DrawerNav";
import { MobileNav } from "./MobileNav";

/**
 * Chrome global ala animex.one: header fixed 70px + drawer burger (bukan sidebar
 * permanen) sehingga konten full-width. Mobile: bottom pill nav.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <DrawerNav open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <Header onMenu={() => setDrawerOpen(true)} />
      <main className="min-h-screen pb-24 pt-[70px] md:pb-0">{children}</main>
      <MobileNav />
    </>
  );
}
