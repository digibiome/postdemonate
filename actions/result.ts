/** Why a form was refused. `field` and `fieldErrors` name the inputs to correct. */
export type ActionFailure = {
  ok: false;
  errorCode: string;
  message: string;
  field?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

/** What every form action returns. The state of a form is undefined until it has been sent. */
export type ActionResult<T = null> = { ok: true; data: T; message?: string } | ActionFailure;

/** The data of an action after which the form moves on to another page. */
export type Redirection = { redirectTo: string };
