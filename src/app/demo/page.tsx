import { PublicShell } from "@/components/public/PublicShell";
import { ReferenceDemoShowcase } from "@/components/public/ReferenceDemoShowcase";

export default function DemoShowcasePage() {
  return (
    <PublicShell maxWidthClass="max-w-[1180px]">
      <ReferenceDemoShowcase />
    </PublicShell>
  );
}
