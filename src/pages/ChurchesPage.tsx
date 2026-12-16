import React from "react";
import { ChurchDetailSheet } from "@/components/churches/ChurchDetailSheet";
import { ChurchDirectoryView } from "@/components/churches/ChurchDirectoryView";
import { useChurchesPageModel } from "@/hooks/use-churches-page-model";

export type ChurchItem = {
  id: number;
  stt: number;
  code: string;
  form: string;
  legalType: string;
  autonomy: string | null;
  name: string;
  shortName: string;
  parentChurchId: number | null;
  parentChurchName: string | null;
  regionCode: string;
  regionName: string;
  foundedYear: number | null;
  oldWard: string | null;
  oldAddress: string | null;
  newAddress: string | null;
  newWard: string | null;
  isInHcm: boolean;
  memberCount: number;
  regularAttendanceCount: number;
  note: string | null;
  pastorId?: number | null;
  pastorName: string | null;
  pastorTitle: string | null;
  pastorRole: string | null;
  pastorPhone: string | null;
  affiliatedCount: number;
};

export type ChurchesPageProps = {
  popupChurchId?: number;
  onPopupClose?: () => void;
  nested?: boolean;
  children?: React.ReactNode;
};

export function ChurchDetailPopup({
  churchId,
  ...props
}: Omit<ChurchesPageProps, "popupChurchId" | "onPopupClose"> & {
  churchId: number;
  onClose: () => void;
}) {
  return (
    <ChurchesPage
      key={churchId}
      popupChurchId={churchId}
      onPopupClose={props.onClose}
      nested={props.nested}
    >
      {props.children}
    </ChurchesPage>
  );
}

export function ChurchesPage({
  popupChurchId,
  onPopupClose,
  nested = false,
  children,
}: ChurchesPageProps = {}) {
  const model = useChurchesPageModel({
    popupChurchId,
    onPopupClose,
    nested,
    children,
  });
  if (popupChurchId) return <ChurchDetailSheet {...model} />;

  return <ChurchDirectoryView model={model} />;
}
