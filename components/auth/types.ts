export enum AuthStep {
  PHONE,
  OTP,
  COMPLETE,
}
export enum AuthProcess {
  OTP_REQUESTED,
  PHONE_REQUESTED,
  OTP_SUCCESSFUL,
}
export type DialogContextValue = {
  open: boolean;
  openDialog: () => void;
  closeDialog: () => void;
} | null;
