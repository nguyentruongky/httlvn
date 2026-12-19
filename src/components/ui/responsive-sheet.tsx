import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

const HeaderActionContext = React.createContext<HTMLDivElement | null>(null);

export function SheetHeaderAction({ children }: { children: React.ReactNode }) {
  const target = React.useContext(HeaderActionContext);
  return target ? createPortal(children, target) : null;
}

const BodyReplacementContext = React.createContext<{
  target: HTMLDivElement | null;
  setActive: React.Dispatch<React.SetStateAction<boolean>>;
} | null>(null);

export function SheetBodyReplacement({ children }: { children: React.ReactNode }) {
  const context = React.useContext(BodyReplacementContext);
  const setActive = context?.setActive;
  React.useLayoutEffect(() => {
    setActive?.(true);
    const scrollContainer = context?.target?.parentElement;
    const previousScrollTop = scrollContainer?.scrollTop ?? 0;
    if (scrollContainer) scrollContainer.scrollTop = 0;
    return () => {
      setActive?.(false);
      if (scrollContainer) scrollContainer.scrollTop = previousScrollTop;
    };
  }, [setActive, context?.target]);
  return context?.target ? createPortal(children, context.target) : null;
}

interface ResponsiveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titleClassName?: string;
  description?: string;
  children: React.ReactNode;
  maxHeight?: string;
  nested?: boolean;
  showCloseButton?: boolean;
  desktopPosition?: "center" | "top";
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
  showCloseButton = true,
  desktopPosition = "center",
}: ResponsiveSheetProps) {
  const [visible, setVisible] = React.useState(open);
  const closing = React.useRef(false);
  React.useEffect(() => {
    if (open) {
      closing.current = false;
      setVisible(true);
    } else {
      setVisible(false);
    }
  }, [open]);
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setVisible(true);
      onOpenChange(true);
    } else if (!closing.current) {
      closing.current = true;
      setVisible(false);
    }
  };
  const [headerActionTarget, setHeaderActionTarget] = React.useState<HTMLDivElement | null>(null);
  const [bodyReplacementTarget, setBodyReplacementTarget] = React.useState<HTMLDivElement | null>(null);
  const [bodyReplaced, setBodyReplaced] = React.useState(false);
  const bodyReplacement = React.useMemo(() => ({ target: bodyReplacementTarget, setActive: setBodyReplaced }), [bodyReplacementTarget]);
  return (
    <BodyReplacementContext.Provider value={bodyReplacement}>
      <HeaderActionContext.Provider value={headerActionTarget}>
        <DialogPrimitive.Root open={visible} onOpenChange={handleOpenChange}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay
              className="responsive-sheet-overlay fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
              style={{ zIndex: nested ? 60 : 40 }}
            />
            <DialogPrimitive.Content
              className={`responsive-sheet-content fixed inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:w-full md:max-w-lg md:rounded-2xl ${desktopPosition === "top" ? "md:top-6" : "md:top-1/2"}`}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget && event.currentTarget.dataset.state === "closed" && closing.current) {
                  closing.current = false;
                  onOpenChange(false);
                }
              }}
              style={{
                zIndex: nested ? 70 : 50,
                maxHeight: `min(${maxHeight ?? '90dvh'}, 95dvh)`,
                ...(typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
                  ? { transform: desktopPosition === "center" ? "translate(-50%, -50%)" : "translateX(-50%)" }
                  : {}),
              }}
            >
              <header className={bodyReplaced ? "sr-only" : "flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 p-5 md:p-6"}>
                <div className="min-w-0 flex-1">
                  <DialogPrimitive.Title
                    className={`wrap-break-word text-xl font-bold tracking-tight text-slate-900 ${titleClassName}`}
                  >
                    {title}
                  </DialogPrimitive.Title>
                  {description && (
                    <DialogPrimitive.Description className="mt-1 text-sm leading-snug text-slate-500">
                      {description}
                    </DialogPrimitive.Description>
                  )}
                </div>
                <div ref={setHeaderActionTarget} className="shrink-0 self-start empty:hidden" />
                {showCloseButton && (
                  <DialogPrimitive.Close
                    aria-label="Đóng"
                    className="shrink-0 cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </DialogPrimitive.Close>
                )}
              </header>
              <div
                className="min-h-0 flex-auto touch-pan-y overflow-y-auto overscroll-contain p-5 pb-safe md:p-6"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <div hidden={bodyReplaced} className="space-y-5">
                  {children}
                </div>
                <div ref={setBodyReplacementTarget} />
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </HeaderActionContext.Provider>
    </BodyReplacementContext.Provider>
  );
}
