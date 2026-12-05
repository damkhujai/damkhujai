import { redirect } from "next/navigation";

// There is no visitor login in this build. The only sign-in is the admin gate on /admin.
export default function LoginRedirect() {
  redirect("/admin");
}
