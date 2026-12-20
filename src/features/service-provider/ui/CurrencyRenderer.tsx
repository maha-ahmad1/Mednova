import Image from "next/image";
import { cn } from "@/lib/utils";

interface CurrencyRendererProps {
  currency: string;
  /** Size of the OMR icon. */
  iconClassName?: string;
}

// OMR is shown as the rial icon, any other currency as its code.
export function CurrencyRenderer({
  currency,
  iconClassName = "w-4 h-4",
}: CurrencyRendererProps) {
  if (currency === "OMR") {
    return (
      <Image
        src="/images/Light22.svg"
        width={14}
        height={14}
        className={cn("translate-y-[1px]", iconClassName)}
        alt="OMR currency"
      />
    );
  }
  return <span className="text-gray-400 text-xs">{currency}</span>;
}
