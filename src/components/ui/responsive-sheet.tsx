import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { createPortal } from "react-dom";

const HeaderActionContext = React.createContext<HTMLDivElement | null>(null);
const MobileHeaderActionContext = React.createContext<HTMLDivElement | null>(null);

export function SheetHeaderAction({ children }: { children: React.ReactNode }) {
  const target = React.useContext(HeaderActionContext);
  return target ? createPortal(children, target) : null;
}

export function SheetMobileHeaderAction({ children }: { children: React.ReactNode }) {
  const target = React.useContext(MobileHeaderActionContext);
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
  footer?: React.ReactNode;
  maxHeight?: string;
  nested?: boolean;
  showCloseButton?: boolean;
  desktopPosition?: "center" | "top";
  stableMobileHeight?: boolean;
  hideHeaderOnMobile?: boolean;
  scrollFooterOnMobile?: boolean;
  mobileFullScreen?: boolean;
}

export function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  titleClassName = "",
  description,
  children,
  footer,
  maxHeight,
  nested = false,
  showCloseButton = true,
  desktopPosition = "center",
  stableMobileHeight = false,
  hideHeaderOnMobile = false,
  scrollFooterOnMobile = false,
  mobileFullScreen = false,
}: ResponsiveSheetProps) {
  const [visible, setVisible] = React.useState(open);
  const closing = React.useRef(false);
  const touchStart = React.useRef<{ x: number; y: number } | null>(null);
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
  const [mobileHeaderActionTarget, setMobileHeaderActionTarget] = React.useState<HTMLDivElement | null>(null);
  const [bodyReplacementTarget, setBodyReplacementTarget] = React.useState<HTMLDivElement | null>(null);
  const [bodyReplaced, setBodyReplaced] = React.useState(false);
  const bodyReplacement = React.useMemo(() => ({ target: bodyReplacementTarget, setActive: setBodyReplaced }), [bodyReplacementTarget]);
  return (
    <BodyReplacementContext.Provider value={bodyReplacement}>
      <HeaderActionContext.Provider value={headerActionTarget}>
        <MobileHeaderActionContext.Provider value={mobileHeaderActionTarget}>
          <DialogPrimitive.Root open={visible} onOpenChange={handleOpenChange}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay
              className="responsive-sheet-overlay fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
              style={{ zIndex: nested ? 60 : 40 }}
            />
            <DialogPrimitive.Content
              aria-label={title}
              className={`responsive-sheet-content fixed flex flex-col border-slate-200 bg-white shadow-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:h-auto md:w-full md:max-w-lg md:overflow-hidden md:rounded-2xl md:border ${mobileFullScreen ? "mobile-full-screen inset-0 h-svh overflow-x-hidden overflow-y-auto overscroll-contain rounded-none border-0" : "inset-x-0 bottom-0 overflow-hidden rounded-t-3xl border"} ${desktopPosition === "top" ? "md:top-6" : "md:top-1/2"}`}
              onTouchStart={(event) => {
                if (mobileFullScreen || !window.matchMedia("(max-width: 767px)").matches) {
                  touchStart.current = null;
                  return;
                }
                const touch = event.touches[0];
                const target = event.target;
                const scrollArea =
                  target instanceof HTMLElement
                    ? target.closest<HTMLElement>("[data-responsive-sheet-scroll]")
                    : null;
                if (!touch || (scrollArea && scrollArea.scrollTop > 0)) {
                  touchStart.current = null;
                  return;
                }
                touchStart.current = { x: touch.clientX, y: touch.clientY };
              }}
              onTouchEnd={(event) => {
                const start = touchStart.current;
                const touch = event.changedTouches[0];
                touchStart.current = null;
                if (
                  !mobileFullScreen &&
                  start &&
                  touch &&
                  touch.clientY - start.y >= 88 &&
                  Math.abs(touch.clientX - start.x) < 100
                ) {
                  handleOpenChange(false);
                }
              }}
              onTouchCancel={() => {
                touchStart.current = null;
              }}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget && event.currentTarget.dataset.state === "closed" && closing.current) {
                  closing.current = false;
                  onOpenChange(false);
                }
              }}
              style={{
                zIndex: nested ? 70 : 50,
                maxHeight: mobileFullScreen && typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? "none" : `min(${maxHeight ?? '90dvh'}, ${stableMobileHeight ? "95vh" : "95dvh"})`,
                ...(typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
                  ? { transform: desktopPosition === "center" ? "translate(-50%, -50%)" : "translateX(-50%)" }
                  : {}),
              }}
            >
              <header className={`${bodyReplaced ? "sr-only" : "flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 p-5 md:p-6"} ${hideHeaderOnMobile ? "hidden md:flex" : ""}`}>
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
                  <div
                    ref={setMobileHeaderActionTarget}
                    className="mt-2 empty:hidden md:hidden"
                  />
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
                className={mobileFullScreen ? "mobile-full-screen-body min-h-0 flex-none overflow-visible p-5 pb-safe md:flex-auto md:touch-pan-y md:overflow-y-auto md:overscroll-contain md:p-6" : "min-h-0 flex-auto touch-pan-y overflow-y-auto overscroll-contain p-5 pb-safe md:p-6"}
                data-responsive-sheet-scroll={!mobileFullScreen ? "" : undefined}
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <div hidden={bodyReplaced} className="space-y-5">
                  {children}
                  {scrollFooterOnMobile && (
                    <div className="space-y-3 pb-5 md:hidden">
                      {description && (
                        <p className="text-sm leading-snug text-slate-500">
                          {description}
                        </p>
                      )}
                      {footer}
                    </div>
                  )}
                </div>
                <div ref={setBodyReplacementTarget} />
              </div>
              {footer && !scrollFooterOnMobile && (
                <div className="shrink-0 border-t border-slate-100 bg-white p-4 pb-safe md:p-5">
                  {hideHeaderOnMobile && description && (
                    <p className="mb-3 text-sm leading-snug text-slate-500 md:hidden">
                      {description}
                    </p>
                  )}
                  {footer}
                </div>
              )}
              {footer && scrollFooterOnMobile && (
                <div className="hidden shrink-0 border-t border-slate-100 bg-white p-4 md:block md:p-5">
                  {footer}
                </div>
              )}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
        </MobileHeaderActionContext.Provider>
      </HeaderActionContext.Provider>
    </BodyReplacementContext.Provider>
  );
}
