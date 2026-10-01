import { AppShell } from "@/components/layout/AppShell";
import { Footer } from "@/components/layout/Footer";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell>
      {children}
      <Footer />
    </AppShell>
  );
}
