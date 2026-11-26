import { z } from "zod";
import { http } from "@/shared/api/http";

export const UserSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  role: z.enum(["member", "admin"]),
});

export type User = z.infer<typeof UserSchema>;

/** POST /login : 200 + l'utilisateur (sans mot de passe), ou HttpError 401. */
export function login(email: string, password: string): Promise<User> {
  return http("/login", UserSchema, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}
