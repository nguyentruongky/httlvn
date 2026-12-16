import { useEffect, useState } from "react";
import type { PastorItem } from "@/pages/PastorPage";

export function usePastorEditState() {
  const [editingPerson, setEditingPerson] = useState<PastorItem | null>(null);
  const [editingChurch, setEditingChurch] = useState<any>(null);

  const [editPastorTitle, setEditPastorTitle] = useState("");
  const [editPastorPhone, setEditPastorPhone] = useState("");
  const [editPastorEmail, setEditPastorEmail] = useState("");
  const [editPastorChucVu, setEditPastorChucVu] = useState("");
  const [editPastorNamSinh, setEditPastorNamSinh] = useState("");
  const [editPastorTenNhiemSo, setEditPastorTenNhiemSo] = useState("");
  const [editPastorNhuDanh, setEditPastorNhuDanh] = useState("");
  const [editPastorDiaChi, setEditPastorDiaChi] = useState("");
  const [editPastorStatus, setEditPastorStatus] = useState("active");
  const [editPastorHistories, setEditPastorHistories] = useState<
    NonNullable<PastorItem["histories"]>
  >([]);

  const [editChurchMemberCount, setEditChurchMemberCount] = useState("");
  const [editChurchRegularAttendance, setEditChurchRegularAttendance] =
    useState("");
  const [editChurchNewAddress, setEditChurchNewAddress] = useState("");
  const [editChurchOldAddress, setEditChurchOldAddress] = useState("");
  const [editChurchNewWard, setEditChurchNewWard] = useState("");
  const [editChurchFoundedYear, setEditChurchFoundedYear] = useState("");
  const [editChurchNote, setEditChurchNote] = useState("");

  useEffect(() => {
    if (editingPerson) {
      setEditPastorTitle(editingPerson.title ?? "");
      setEditPastorPhone(editingPerson.phone ?? "");
      setEditPastorEmail(editingPerson.email ?? "");
      setEditPastorChucVu(editingPerson.chucVu ?? "");
      setEditPastorNamSinh(editingPerson.namSinh?.toString() ?? "");
      setEditPastorTenNhiemSo(editingPerson.tenNhiemSo ?? "");
      setEditPastorNhuDanh(editingPerson.nhuDanh ?? "");
      setEditPastorDiaChi(editingPerson.diaChi ?? "");
      setEditPastorStatus(editingPerson.status ?? "active");
      setEditPastorHistories(editingPerson.histories ?? []);
    }
  }, [editingPerson]);

  useEffect(() => {
    if (editingChurch) {
      setEditChurchMemberCount(editingChurch.memberCount?.toString() ?? "");
      setEditChurchRegularAttendance(
        editingChurch.regularAttendanceCount?.toString() ?? "",
      );
      setEditChurchNewAddress(editingChurch.newAddress ?? "");
      setEditChurchOldAddress(editingChurch.oldAddress ?? "");
      setEditChurchNewWard(editingChurch.newWard ?? "");
      setEditChurchFoundedYear(editingChurch.foundedYear?.toString() ?? "");
      setEditChurchNote(editingChurch.note ?? "");
    }
  }, [editingChurch]);

  return { editingPerson, setEditingPerson, editingChurch, setEditingChurch, editPastorTitle, setEditPastorTitle, editPastorPhone, setEditPastorPhone, editPastorEmail, setEditPastorEmail, editPastorChucVu, setEditPastorChucVu, editPastorNamSinh, setEditPastorNamSinh, editPastorTenNhiemSo, setEditPastorTenNhiemSo, editPastorNhuDanh, setEditPastorNhuDanh, editPastorDiaChi, setEditPastorDiaChi, editPastorStatus, setEditPastorStatus, editPastorHistories, setEditPastorHistories, editChurchMemberCount, setEditChurchMemberCount, editChurchRegularAttendance, setEditChurchRegularAttendance, editChurchNewAddress, setEditChurchNewAddress, editChurchOldAddress, setEditChurchOldAddress, editChurchNewWard, setEditChurchNewWard, editChurchFoundedYear, setEditChurchFoundedYear, editChurchNote, setEditChurchNote };
}
