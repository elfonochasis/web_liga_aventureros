import Link from "next/link";
import { IconSlot } from "@/components/Icon";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <IconSlot name="magic-portal" size={96} tone="mana" />
      <h1 className="title-epic mt-6 text-4xl">Te has perdido en la mazmorra</h1>
      <p className="subtitle-flavor mt-4 text-lg">Este pasadizo no lleva a ninguna parte. Quizá un portal mágico se lo tragó.</p>
      <Link href="/" className="btn mt-8">Volver a la taberna</Link>
    </div>
  );
}
