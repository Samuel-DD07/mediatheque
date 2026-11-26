import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UserSchema, type User } from "./api";

type AuthState = {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
};

// Ce qui est relu depuis le localStorage : n'importe qui peut y écrire, donc on valide.
const PersistedAuthSchema = z.object({ user: UserSchema.nullable() });

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    {
      name: "mediatheque-auth",
      partialize: (state) => ({ user: state.user }), // les fonctions ne se sauvegardent pas
      merge: (persisted, current) => {
        const result = PersistedAuthSchema.safeParse(persisted);
        return result.success ? { ...current, user: result.data.user } : current;
      },
    },
  ),
);

/** Pour les pages sous RequireAuth : l'utilisateur est forcément là, sinon c'est un bug de routage. */
export function useCurrentUser(): User {
  const user = useAuthStore((state) => state.user);
  if (!user) {
    throw new Error("useCurrentUser : aucun utilisateur connecté (page placée hors de RequireAuth ?)");
  }
  return user;
}
