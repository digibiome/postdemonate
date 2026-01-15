import { createContext, useContext } from 'react';
export const UNSET = Symbol('UNSET');
export function createStrictContext<T>() {
  const Context = createContext<T | typeof UNSET>(UNSET);
  function useStrictContext() {
    const value = useContext(Context);
    if (value === UNSET) throw new Error('Context used outside its Provider');
    return value;
  }

  return [useStrictContext, Context.Provider] as const;
}
