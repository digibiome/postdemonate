import { createContext, type Dispatch } from 'react';

export const DonationDialogStateContext = createContext(
  undefined as [boolean, Dispatch<boolean>] | undefined,
);
