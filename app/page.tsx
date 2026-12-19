import { redirect } from "next/navigation";
import { inicioDe, sesionActual } from "@/lib/sesion";

export default async function Inicio() {
  redirect(inicioDe(await sesionActual()));
}
