import type { ActionFailure, ActionResult } from '@/actions/result';
import { flattenError, type ZodError } from 'zod';

export function mapSchemaError(error: ZodError): ActionFailure {
  const { fieldErrors, formErrors } = flattenError(error);

  return {
    ok: false,
    errorCode: 'INVALID_FORM',
    message: formErrors[0] ?? 'Check the highlighted fields.',
    fieldErrors,
  };
}

export function selectFormMessage(state: ActionResult<unknown> | undefined) {
  return state?.ok === false ? state.message : undefined;
}

export function selectFieldMessage(state: ActionResult<unknown> | undefined, field: string) {
  if (state?.ok !== false) return undefined;
  return state.fieldErrors?.[field]?.[0] ?? (state.field === field ? state.message : undefined);
}
