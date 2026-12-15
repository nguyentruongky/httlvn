import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Drawer } from 'vaul';
import { X } from 'lucide-react';
import { useMediaQuery } from '@/hooks/use-media-query';

interface ResponsiveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titleClassName?: string;
  description?: string;
  children: React.ReactNode;
  maxHeight?: string;
  nested?: boolean;
}

export function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  titleClassName = "",
  description,
  children,
  maxHeight,
  nested = false,
}: ResponsiveSheetProps) {
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const sheetContentClass =
    'fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-6 [scrollbar-width:none] &::-webkit-scrollbar:[hidden] transition-all duration-300 ease-out scale-100 opacity-100 data-[state=open]:scale-100 data-[state=open]:opacity-100 data-[state=closed]:scale-95 data-[state=closed]:opacity-0';

  const drawerContentClass =
    'fixed inset-x-0 bottom-0 z-50 mt-20 flex max-h-[92vh] flex-col rounded-t-3xl border-t border-slate-200 bg-white pb-safe transition-all duration-300 ease-out translate-y-0 data-[state=open]:translate-y-0 data-[state=closed]:translate-y-full';

  const sheetMaxHeight = maxHeight ? `max-h-[${maxHeight}]` : 'max-h-[90vh]';
  const drawerMaxHeight = maxHeight ? `max-h-[${maxHeight}]` : 'max-h-[92vh]';

  if (isDesktop) {
    return (
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs transition-opacity duration-300" />
          <DialogPrimitive.Content className={`${sheetContentClass} ${sheetMaxHeight}`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <div className="min-w-0 flex-1">
                <DialogPrimitive.Title className={`break-words text-xl font-bold tracking-tight text-slate-900 ${titleClassName}`}>
                  {title}
                </DialogPrimitive.Title>
                {description && (
                  <DialogPrimitive.Description className="text-sm text-slate-500 mt-1 leading-snug">
                    {description}
                  </DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close className="ml-auto shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </DialogPrimitive.Close>
            </div>
            <div className="space-y-5">{children}</div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  const DrawerRoot = nested ? Drawer.NestedRoot : Drawer.Root;
  return (
    <DrawerRoot open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs transition-opacity duration-300" />
        <Drawer.Content className={`${drawerContentClass} ${drawerMaxHeight}`}>
          <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-slate-300" />
          <div className="p-5 overflow-y-auto [scrollbar-width:none] &::-webkit-scrollbar:[hidden]">
            <Drawer.Title className={`break-words text-xl font-bold tracking-tight text-slate-900 ${titleClassName}`}>
              {title}
            </Drawer.Title>
            {description && (
              <Drawer.Description className="text-sm text-slate-500 mt-1 leading-snug">
                {description}
              </Drawer.Description>
            )}
            <div className="mt-5 space-y-5">{children}</div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </DrawerRoot>
  );
}
