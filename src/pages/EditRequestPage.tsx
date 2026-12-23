import { useNavigate, useParams } from "@tanstack/react-router";
import { EditRequestForm } from "@/components/details/EditRequestForm";
import type { ComponentProps } from "react";
import { useEffect, useState } from "react";

type Draft = ComponentProps<typeof EditRequestForm> & { returnTo: string };

export function loadEditRequest(target: string): Draft | null {
  try {
    const raw = sessionStorage.getItem(`edit-request:${target}`);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Draft;
    if (
      !["church", "pastor"].includes(draft.targetType) ||
      !draft.targetId ||
      !draft.values
    )
      return null;
    return draft;
  } catch {
    return null;
  }
}

export function EditRequestPage() {
  const { target } = useParams({ from: "/de-nghi-chinh-sua/$target" });
  const navigate = useNavigate();
  const draft = loadEditRequest(target);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 768px)").matches);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  if (!draft)
    return (
      <div className="p-6">
        Vui lòng mở thông tin Hội Thánh hoặc giáo phẩm và chọn “Đề nghị chỉnh
        sửa”.
      </div>
    );
  return (
    <EditRequestForm
      key={target}
      {...draft}
      page={!isDesktop}
      forceOpen={isDesktop}
      headerAction={false}
      onExit={() => {
        sessionStorage.setItem("edit-route-direction", "back");
        void navigate({ to: draft.returnTo || "/" });
      }}
    />
  );
}
