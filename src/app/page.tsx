import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";

export default function Home() {
  return (
    <AppProvider>
      <a href="#kandungan" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-crimson focus:px-4 focus:py-2 focus:text-white">
        Langkau ke kandungan
      </a>
      <AppShell />
    </AppProvider>
  );
}
