import {
  MapPin,
  Tag,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { useRouter, useSearchParams } from "next/navigation";

const EquipmentCard=({id, item, isAvailable})=>{
    const { data: session, isPending } = useSession();
    const router = useRouter();
    
    const handleViewDetails = (id) => {
        if (isPending) return;
        const detailsPath = `/equipment/${id}`;
        if (!session?.user) {
        router.push(`/sign-in?callbackUrl=${encodeURIComponent(detailsPath)}`);
        return;
        }
        router.push(detailsPath);
    };
    return (
    <article
        key={id}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
    >
        {/* Uniform Image */}
        <div className="relative h-52 w-full overflow-hidden bg-slate-100">
        <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
        />
        <span
            className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
            isAvailable
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
            }`}
        >
            {isAvailable ? (
            <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Available ({item.availableQuantity})
            </>
            ) : (
            <>
                <AlertCircle className="h-3.5 w-3.5" />
                Booked Out
            </>
            )}
        </span>
        </div>

        {/* Card Details */}
        <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 truncate text-amber-700">
            <Tag className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{item.category}</span>
            </span>
            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
            {item.rentalType || "Daily"}
            </span>
        </div>

        <h2 className="mt-2 line-clamp-1 text-lg font-bold text-slate-900">
            {item.name}
        </h2>

        <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{item.location}</span>
        </div>

        <div className="mt-auto pt-5">
            <div className="mb-4 flex items-baseline justify-between border-t border-slate-100 pt-3.5">
            <span className="text-xs font-medium text-slate-500">
                Rental Price
            </span>
            <div className="text-right">
                <span className="text-xl font-extrabold text-slate-900">
                ৳{Number(item.rentalPrice).toLocaleString()}
                </span>
                <span className="text-xs font-medium text-slate-500">
                {" "}
                / {item.rentalType || "Day"}
                </span>
            </div>
            </div>

            <button
            type="button"
            onClick={() => handleViewDetails(id)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-400 cursor-pointer"
            >
            <span>View Details</span>
            <ArrowUpRight className="h-4 w-4" />
            </button>
        </div>
        </div>
    </article>
    );
}

export default EquipmentCard;