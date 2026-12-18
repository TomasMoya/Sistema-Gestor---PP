"use client";

import { useEffect, useState } from "react";
import { userDataRepository } from "@/lib/repositories/user-data-repository";
import type { Coins } from "@/lib/coins/coin";

const FALLBACK_CURRENCY: Coins = "EUR";

interface BaseCurrencyState {
  /** Moneda base del perfil (`user_data.moneda`); "EUR" hasta que `ready` sea `true` o si no hay perfil. */
  currency: Coins;
  /** `true` una vez que se intentó cargar el perfil (haya o no moneda real). */
  ready: boolean;
  /** Guarda la nueva moneda base en el perfil (persistente) y actualiza `currency` al instante. */
  setCurrency: (currency: Coins) => Promise<void>;
}

/** Moneda base guardada en el perfil del usuario, para precargarla como default en selectores de moneda. */
export function useBaseCurrency(): BaseCurrencyState {
  const [state, setState] = useState<Omit<BaseCurrencyState, "setCurrency">>({ currency: FALLBACK_CURRENCY, ready: false });

  useEffect(() => {
    let active = true;
    userDataRepository.getUserData().then((perfil) => {
      if (!active) return;
      setState({ currency: perfil?.moneda ?? FALLBACK_CURRENCY, ready: true });
    });
    return () => {
      active = false;
    };
  }, []);

  async function setCurrency(currency: Coins) {
    await userDataRepository.updateUserData({ moneda: currency });
    setState((prev) => ({ ...prev, currency }));
  }

  return { ...state, setCurrency };
}
