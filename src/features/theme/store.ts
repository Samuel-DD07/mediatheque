import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark";

type ThemeState = {
  theme: Theme;
  toggle: () => void;
};

const PersistedThemeSchema = z.object({ theme: z.enum(["light", "dark"]) });

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: "light",
      toggle: () => set((state) => ({ theme: state.theme === "light" ? "dark" : "light" })),
    }),
    {
      name: "mediatheque-theme",
      partialize: (state) => ({ theme: state.theme }),
      merge: (persisted, current) => {
        const result = PersistedThemeSchema.safeParse(persisted);
        return result.success ? { ...current, theme: result.data.theme } : current;
      },
    },
  ),
);
