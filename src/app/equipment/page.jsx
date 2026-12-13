import { Suspense } from "react";
import AllEquipmentContent from "@/components/equipment/AllEquipmentContent";

export default function AllEquipmentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 py-16 text-center text-sm font-semibold text-slate-600">
          Loading equipment catalog...
        </div>
      }
    >
      <AllEquipmentContent />
    </Suspense>
  );
}