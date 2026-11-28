import { redirect } from "next/navigation";
import { currentTeacher } from "@/lib/teacher";

export default async function Home() {
  redirect((await currentTeacher()) ? "/dashboard" : "/login");
}
