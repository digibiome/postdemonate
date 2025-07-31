import { createContext, RefObject } from 'react';

const AuthContext = createContext(undefined as RefObject<HTMLDialogElement | null> | undefined);
export default AuthContext;
