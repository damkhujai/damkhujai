import { redirect } from "next/navigation";

// There is one map now (the home page) with every filter in its Filter drawer. Keep old /map links working.
export default function MapRedirect() {
  redirect("/");
}
