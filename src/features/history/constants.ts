export const MOVEMENT_TYPES = ["IN", "OUT", "TRANSFER", "ADJUST", "REVERSAL"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const TYPE_LABEL: Record<MovementType, string> = {
  IN: "Nhập",
  OUT: "Lấy",
  TRANSFER: "Chuyển",
  ADJUST: "Kiểm kê",
  REVERSAL: "Huỷ thao tác",
};
