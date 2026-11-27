import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/lib/routes";

export default function AccountRedirectPage() {
  redirect(APP_ROUTES.account);
}
