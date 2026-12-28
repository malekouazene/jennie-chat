"use client";
import { useEffect, useState } from "react";

const OPENING = new Date("2026-12-29T18:00:00+01:00").getTime();
const DOORS = [["#3f2c78", "JENNIE"], ["#9b0b25", "RUBY"], ["#93a58a", "JANE"], ["#e8c96f", "KIM"]];

export default function Gate({ children }) {
  const [left, setLeft] = useState(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, OPENING - Date.now()));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  if (left === null) return null;
  if (left === 0) return children;

  const s = Math.floor(left / 1000);
  const time = [["Days", s / 86400], ["Hours", (s / 3600) % 24], ["Minutes", (s / 60) % 60], ["Seconds", s % 60]];

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-linear-to-b from-[#fdfaf6] to-[#f3e8ee] px-4 py-8">
      <div>
        <p className="mb-3 text-xs font-bold tracking-[0.35em] text-[#9b0b25]">COMING SOON</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">JENNIE BIRTHDAY CHAT 🎂</h1>
        <p className="mt-3 text-stone-600">Four doors. One stranger. Same love for our girl.</p>
      </div>

      <div className="flex gap-3 sm:gap-5">
        {DOORS.map(([color, name]) => (
          <div key={name} className="relative h-24 w-16 rounded-t-lg p-1.5 shadow-lg sm:h-36 sm:w-24" style={{ background: color }}>
            <div className="h-full border-2 border-white/30" />
            <span className="absolute inset-x-0 top-1/4 text-[10px] font-bold text-white sm:text-sm" style={{ textShadow: "0 1px 3px #000a" }}>{name}</span>
            <span className="absolute right-3 top-[58%] h-2 w-2 rounded-full bg-stone-100 shadow" />
          </div>
        ))}
      </div>

      <div className="grid w-full max-w-md grid-cols-4 gap-2 sm:gap-3">
        {time.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white py-4 shadow-md">
            <p className="text-3xl font-extrabold text-[#3f2c78] tabular-nums sm:text-4xl">{String(Math.floor(value)).padStart(2, "0")}</p>
            <p className="mt-1 text-[10px] uppercase tracking-wider text-stone-500">{label}</p>
          </div>
        ))}
      </div>
    </main>
  );
}