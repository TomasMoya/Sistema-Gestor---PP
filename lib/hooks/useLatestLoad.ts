"use client";

import { useCallback, useRef } from "react";

/**
 * Para pantallas que pueden pedir sus datos otra vez antes de que responda la carga anterior
 * (cambio de grupo, de mes o de registro). Cada carga llama a la función devuelta al empezar y
 * recibe `isLatest`: si da `false`, ya hay otra más nueva y su respuesta se descarta. Aplicarla
 * haría reaparecer lo borrado o mostraría datos del contexto anterior.
 */
export function useLatestLoad(): () => () => boolean {
  const last = useRef(0);
  return useCallback(() => {
    const current = ++last.current;
    return () => current === last.current;
  }, []);
}
