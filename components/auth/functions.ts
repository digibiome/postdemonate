import { AuthProcess, AuthStep } from '@/components/auth/types';
import { createContext, useContext, useReducer } from 'react';

export function useAuthFormSteps() {
  return useReducer(authStepReducer, AuthStep.PHONE);
}
function authStepReducer(step: AuthStep, action: AuthProcess): AuthStep {
  switch (step) {
    case AuthStep.PHONE:
      if (action === AuthProcess.OTP_REQUESTED) return AuthStep.OTP;
      return step;
    case AuthStep.OTP:
      if (action === AuthProcess.OTP_SUCCESSFUL) return AuthStep.COMPLETE;
      if (action === AuthProcess.PHONE_REQUESTED) return AuthStep.PHONE;
      return step;
    case AuthStep.COMPLETE:
      return step;
    default:
      return step;
  }
}
