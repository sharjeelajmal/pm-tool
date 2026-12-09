import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getCrmContext } from "@/lib/crm/access";
import { getWorkspaceSession } from "@/lib/session";
import { BrandMark } from "@/components/shell/AppShell";
import { CrmProvider } from "@/components/crm/CrmProvider";
import { CrmShell } from "@/components/crm/CrmShell";

export const metadata: Metadata = {
  title: "Leads CRM · PM Tool",
};

export const dynamic = "force-dynamic";

async function resolveAccess() {
  try {
    return await getCrmContext();
  } catch (error) {
    console.error("CRM access check failed:", error);
    return { ok: false as const, status: 500, error: "Could not reach the database. Please try again." };
  }
}

async function resolveSession() {
  try {
    return await getWorkspaceSession();
  } catch (error) {
    // The shell fetches /api/session itself when this is missing.
    console.error("Workspace session lookup failed:", error);
    return null;
  }
}

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const [result, session] = await Promise.all([resolveAccess(), resolveSession()]);

  if (!result.ok) {
    return (
      <div className="relative min-h-dvh flex items-center justify-center overflow-hidden bg-[var(--app-bg)] px-5 pt-safe pb-safe font-sans text-slate-900 dark:text-slate-100">
        {/* Same soft backdrop as the app shell */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 app-dot-grid [mask-image:radial-gradient(ellipse_at_top,black_15%,transparent_65%)]" />
          <div className="absolute -top-40 right-[8%] w-[30rem] h-[30rem] rounded-full bg-blue-400/[0.10] dark:bg-blue-500/[0.07] blur-3xl" />
        </div>

        <div className="relative w-full max-w-sm animate-fade-up">
          <div className="flex items-center justify-center gap-2.5 mb-6">
            <BrandMark size={34} />
            <span className="text-[17px] font-extrabold tracking-tight">PM Tool</span>
          </div>

          <div className="rounded-3xl border border-slate-200/70 dark:border-white/[0.08] bg-white/90 dark:bg-[#0F172A]/90 backdrop-blur-xl p-7 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_48px_-24px_rgba(15,23,42,0.3)] dark:shadow-[0_24px_48px_-24px_rgba(0,0,0,0.8)]">
            <div className="relative w-16 h-16 mx-auto mb-5">
              <span className="absolute inset-0 rounded-[22px] bg-blue-600/20 dark:bg-blue-500/25 rotate-6" />
              <span className="absolute inset-0 rounded-[22px] bg-blue-600 flex items-center justify-center shadow-[0_10px_24px_-12px_rgba(37,99,235,0.8)]">
                <ShieldAlert className="w-7 h-7 text-white" />
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/15 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/20">
              Leads module
            </span>
            <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">No access to Leads</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{result.error}</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">Ask your business admin to share the Leads module with you.</p>
            <Link
              href="/"
              className="group mt-6 inline-flex w-full items-center justify-center gap-2 h-11 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.12),0_8px_20px_-10px_rgba(37,99,235,0.7)] active:scale-[0.98] transition-all"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              Back to workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CrmProvider me={result.ctx}>
      <CrmShell session={session}>{children}</CrmShell>
    </CrmProvider>
  );
}
