import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[100svh] place-items-center px-6 text-center">
      <div className="space-y-4">
        <p className="text-6xl" aria-hidden>
          🍽️
        </p>
        <h1 className="text-2xl font-black text-ink">This plate is empty</h1>
        <Link href="/" className="inline-block rounded-full bg-primary-600 px-6 py-3 font-extrabold text-white">
          Play Healthy Plate Catcher
        </Link>
      </div>
    </main>
  );
}
