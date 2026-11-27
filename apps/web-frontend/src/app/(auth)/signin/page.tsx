import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/lib/routes";

export default function SignInRedirectPage() {
  redirect(APP_ROUTES.login);
}
