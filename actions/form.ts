import type { ActionError, ActionState } from '@/domain/types';
import { flattenError, type ZodError } from 'zod';

export function mapSchemaError(error: ZodError): ActionError {
  const { fieldErrors, formErrors } = flattenError(error);

  return {
    errorCode: 'INVALID_FORM',
    message: formErrors[0] ?? 'Check the highlighted fields.',
    fieldErrors,
  };
}

export function selectFormMessage(state: ActionState | undefined) {
  if (!state) return undefined;
  if (!('message' in state)) return undefined;
  return state.message;
}

export function selectFieldMessage(state: ActionState | undefined, field: string) {
  if (!state) return undefined;
  if (!('message' in state)) return undefined;
  return state.fieldErrors?.[field]?.[0] ?? (state.field === field ? state.message : undefined);
}
