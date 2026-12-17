import { useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { pastorRoles } from '@/shared/edit-requests';

export function RoleSelect({ id, value, onChange, className }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = value && !pastorRoles.some(role => role === value)
    ? [value, ...pastorRoles]
    : [...pastorRoles];

  return (
    <div
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        onClick={() => setOpen(previous => !previous)}
        className={`${className ?? ''} flex items-center justify-between gap-2 text-left`}
      >
        <span className="min-w-0 truncate">{value || 'Chọn chức vụ'}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 overflow-hidden">
        <div id={`${id}-options`} role="group" aria-label="Chọn chức vụ" className="mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {options.map(role => (
            <button
              key={role}
              type="button"
              aria-pressed={role === value}
              onClick={() => {
                onChange(role);
                setOpen(false);
                trigger.current?.focus();
              }}
              className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-blue-50 focus-visible:bg-blue-50 focus-visible:outline-none ${role === value ? 'bg-blue-50 font-medium text-blue-700' : 'text-slate-900'}`}
            >
              {role}
              {role === value && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
            </button>
          ))}
        </div>
        </div>
      </div>
    </div>
  );
}
