
import type { Metadata } from "next"; import "./globals.css";
export const metadata: Metadata = { title: "Meterline — LLM Cost Optimizer", description: "Find out what your LLM workload really costs, and what it should cost." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
