import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FilterChipOption<T extends string = string> = {
  value: T;
  label: string;
};

export function FilterChips({
  options,
  value,
  onChange,
  className,
}: {
  options: FilterChipOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-1.5 overflow-x-auto pb-1 scrollbar-none [&::-webkit-scrollbar]:hidden", className)}>
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="sm"
          variant={value === option.value ? "default" : "outline"}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className="min-h-9 shrink-0 rounded-full px-3 py-1.5 text-xs"
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
