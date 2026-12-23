import type { ChangeEventHandler, FormEventHandler } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/form";

export function DirectorySearchBar({
  value,
  onChange,
  onSubmit,
  placeholder,
}: {
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  placeholder: string;
}) {
  return (
    <div className="sticky top-0 z-20 -mx-4 border-b border-slate-200 bg-slate-50 px-4 py-3 md:-mx-8 md:px-8">
      <form className="relative" onSubmit={onSubmit}>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-indigo-600" />
        <Input
          type="search"
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-12 border-slate-300 pl-12 text-sm shadow-sm placeholder:text-slate-500"
        />
      </form>
    </div>
  );
}
