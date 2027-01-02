# Historial de versiones

Todas las versiones y los commits incluidos, de la más reciente a la más antigua.

> **Un push, una versión**
> Se revisan todos los commits del push y se aplica el incremento de mayor prioridad: `mayor` > `feat` > `fix`.

## Reglas de incremento

Se reconoce el prefijo al inicio del mensaje de commit.

| Prefijo | Incremento | Ejemplo | Efecto |
| --- | --- | --- | --- |
| `mayor:` | MAYOR | 1.1.1 → 2.0.0 | Reinicia menor y parche |
| `feat:` | MENOR | 1.1.1 → 1.2.0 | Reinicia el parche |
| `fix:` | PARCHE | 1.1.1 → 1.1.2 | Conserva mayor y menor |

## Versiones publicadas

### 0.10.0

0.9.1 → 0.10.0 · Incremento menor · 1 commits · 2027-01-02

**Nuevas funcionalidades**

- `0392c18` feat: adding checkpoints for tasks and events

---


### 0.9.1

0.9.0 → 0.9.1 · Incremento parche · 1 commits · 2026-12-29

**Correcciones**

- `43aea4d` fix: modifying the dark color in the map

---


### 0.9.0

0.8.1 → 0.9.0 · Incremento menor · 1 commits · 2026-12-29

**Nuevas funcionalidades**

- `a6ac7c7` feat: Adding map, modifying forms, adding color for categories

---


### 0.8.1

0.8.0 → 0.8.1 · Incremento parche · 1 commits · 2026-12-21

**Correcciones**

- `7102be0` fix: adding an invitation screen for groups

---


### 0.8.0

0.7.1 → 0.8.0 · Incremento menor · 1 commits · 2026-12-18

**Nuevas funcionalidades**

- `0fd662a` feat: adding 'Hoy' section and inviting people to groupt through email

---


### 0.7.1

0.7.0 → 0.7.1 · Incremento parche · 1 commits · 2026-12-15

**Correcciones**

- `cf5e7b0` fix: Adding state for onSubmit()

---


### 0.7.0

0.6.0 → 0.7.0 · Incremento menor · 1 commits · 2026-12-15

**Nuevas funcionalidades**

- `4b0e33e` feat: Adding groups

---


### 0.6.0

0.5.0 → 0.6.0 · Incremento menor · 1 commits · 2026-12-15

**Nuevas funcionalidades**

- `a03520f` feat: Adding CRUD and week in the calendar, register form for new users and finance goals

---


### 0.5.0

0.4.0 → 0.5.0 · Incremento menor · 1 commits · 2026-12-08

**Nuevas funcionalidades**

- `c54766e` feat: Adding multi-tenancy, listing payments in the calendar and crossing out already done tasks

---


### 0.4.0

0.3.1 → 0.4.0 · Incremento menor · 1 commits · 2026-11-28

**Nuevas funcionalidades**

- `fa0bac1` feat: Adding the calendar with tasks and finances

---


### 0.3.1

0.3.0 → 0.3.1 · Incremento parche · 1 commits · 2026-11-23

**Correcciones**

- `16207ed` fix: Adding focus on search component after click de search icon and deleting an duplicated sorter icon

---


### 0.3.0

0.2.0 → 0.3.0 · Incremento menor · 1 commits · 2026-11-21

**Nuevas funcionalidades**

- `0863496` feat: Adding option for create personalized categories in tasks and finances

---


### 0.2.0

0.1.2 → 0.2.0 · Incremento menor · 1 commits · 2026-11-21

**Nuevas funcionalidades**

- `b227c4b` feat: adding function to convert the total ammount to another currency and select a default currency using the Exchange Rate API

---


### 0.1.2

0.1.1 → 0.1.2 · Incremento parche · 1 commits · 2026-11-14

**Correcciones**

- `3302157` fix: agrega el workflow de versionado y el .gitignore que faltaban subir

---


### 0.1.1 — Versión inicial

Punto de partida del historial. Los siguientes incrementos se calculan desde esta versión.

---

### Notas de la convención

- Sin `mayor:`, `feat:` o `fix:`, no se incrementa la versión.
- `mayor:` es una regla propia; Conventional Commits utiliza `!` o `BREAKING CHANGE` para cambios incompatibles.
