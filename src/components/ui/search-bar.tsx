import type { ChangeEventHandler, FormEventHandler, KeyboardEventHandler } from "react";
import { Search } from "lucide-react";
import { TextInput } from "@/components/ui/text-input";
import { cn } from "@/lib/utils";

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder,
  className,
  id,
  onKeyDown,
  onClear,
  tone = "indigo",
}: {
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  placeholder: string;
  className?: string;
  id?: string;
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  onClear?: () => void;
  tone?: "indigo" | "emerald";
}) {
  return (
    <form className={cn("relative", className)} onSubmit={onSubmit} role="search">
      <Search className={cn("pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2", tone === "emerald" ? "text-slate-400" : "text-indigo-600")} />
      <TextInput
        id={id}
        type="search"
        value={value}
        onChange={(event) => {
          onChange(event);
          if (!event.target.value) onClear?.();
        }}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(
          "h-12 border-slate-300 pl-12 text-sm shadow-sm placeholder:text-slate-500 focus-visible:border-slate-300 focus-visible:ring-0 focus-visible:ring-offset-0",
          tone === "emerald" && "py-3 pr-4",
        )}
      />
    </form>
  );
}
