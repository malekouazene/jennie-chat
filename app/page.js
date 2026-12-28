"use client";
import { useEffect, useRef, useState } from "react";
import { supabase, getUserId } from "../lib/supabase";

const DOORS = [["JENNIE", "#3f2c78"], ["RUBY", "#9b0b25"], ["JANE", "#93a58a"], ["KIM", "#e8c96f"]];
const btn = "rounded-full bg-stone-200 px-5 py-2 cursor-pointer";

export default function Home() {
  const [door, setDoor] = useState(null);
  const [room, setRoom] = useState(null);
  const [me, setMe] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [ended, setEnded] = useState(false);
  const [opening, setOpening] = useState(null);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const bottom = useRef(null);

  async function go(nextDoor) {
    if (busy.current) return;
    busy.current = true;
    try {
      setError("");
      setMe(await getUserId());
      const { error } = await supabase.rpc("leave");
      if (error) throw error;
      setRoom(null); setMessages([]); setEnded(false); setText("");
      setDoor(nextDoor);
    } catch {
      setError("Connection failed. Please try again.");
    } finally {
      busy.current = false; setOpening(null);
    }
  }

  // Matching: ask every 2 seconds until a partner is found
  useEffect(() => {
    if (!door || room) return;
    let alive = true, timer;
    async function search() {
      const { data, error } = await supabase.rpc("find_match", { d: door });
      if (!alive) return;
      setError(error ? "Connection problem, retrying…" : "");
      if (data) setRoom(data); else timer = setTimeout(search, 2000);
    }
    search();
    return () => { alive = false; clearTimeout(timer); };
  }, [door, room]);

  // Chat: realtime messages and heartbeat
  useEffect(() => {
    if (!room) return;
    let alive = true;
    const add = (list) => alive && setMessages((old) =>
      [...new Map([...old, ...list].map((m) => [m.id, m])).values()].sort((a, b) => a.id - b.id));
    const channel = supabase.channel("room-" + room)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `room_id=eq.${room}` },
        (p) => add([p.new]))
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED") return;
        const { data } = await supabase.from("messages").select().eq("room_id", room);
        if (data) add(data);
      });
    const beat = setInterval(async () => {
      const { data } = await supabase.rpc("ping", { r: room });
      if (alive && data === false) setEnded(true);
    }, 3000);
    return () => { alive = false; clearInterval(beat); supabase.removeChannel(channel); };
  }, [room]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "nearest" }); }, [messages]);

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    const { error } = await supabase.from("messages").insert({ room_id: room, body });
    if (error) { setText(body); setError("Message not sent."); } else setError("");
  }

  async function report() {
    if (!window.confirm("Report and block this person?")) return;
    const { error } = await supabase.rpc("report", { r: room });
    if (error) setError("Report failed. Please try again."); else go(door);
  }

  const color = DOORS.find((d) => d[0] === door)?.[1];
  const light = door === "JANE" || door === "KIM";
  const tag = <span className="inline-block rounded-full px-5 py-1.5 text-sm font-bold" style={{ background: color, color: light ? "#17141a" : "#fff" }}>LIKE {door}</span>;
  const card = "rounded-3xl bg-[#f6f2ee] p-6";
  const pill = "rounded-full bg-[#e7e3e0] px-5 py-2 text-sm font-semibold cursor-pointer hover:bg-[#dbd6d2]";
  const steps = [["Pick a door", "Choose the door that fits your vibe."], ["Get matched", "We’ll match you with another Ruby who picked the same door."], ["Chat", "Enjoy a private chat. Leave anytime."]];
  const ink = light ? "#17141a" : "#fff";

  return (
    <main className={room ? "mx-auto flex h-dvh max-w-3xl flex-col px-3 py-2" : "mx-auto max-w-5xl px-4 py-4 sm:py-10"}>
                <h1 className={room ? "text-left text-xs font-bold text-stone-500" : "text-2xl font-extrabold tracking-tight sm:text-4xl"}>JENNIE BIRTHDAY CHAT  {room ? "  MADE BY CIA" : " 🎂"}</h1>
      <p role="alert" className={room ? "text-sm text-red-700" : "min-h-6 text-sm text-red-700"}>{error}</p>

      {!door && (<>
        <p className="mx-auto max-w-md text-sm text-stone-600 sm:text-lg">Pick a door and get matched with another Ruby who picked the same door.</p>
        <div className="mx-auto mt-4 grid max-w-[calc((100svh-230px)*0.72)] grid-cols-2 gap-4 sm:mt-10 sm:max-w-none sm:grid-cols-4 sm:gap-9">
          {DOORS.map(([name, c]) => (
            <button key={name} aria-label={`Like ${name}`} className={`door aspect-21/29 cursor-pointer rounded-sm p-1.5 sm:p-2.5 shadow-[0_8px_14px_-6px_#0006] transition hover:-translate-y-1 ${opening === name ? "open" : ""}`} style={{ background: c, filter: "saturate(1.05)" }}
              onClick={() => { setOpening(name); go(name); }}>
              <span className="leaf relative block h-full text-lg font-extrabold leading-tight text-white sm:text-3xl shadow-[0_0_0_2px_#0003]" style={{ background: c, textShadow: "0 1px 4px #0005" }}>
                <span className="absolute inset-x-[13%] top-[7%] h-[46%] border-4 border-black/10 shadow-[inset_0_0_0_2px_#fff2]" />
                <span className="absolute inset-x-[13%] bottom-[7%] h-[30%] border-4 border-black/10 shadow-[inset_0_0_0_2px_#fff2]" />
                <span className="absolute inset-x-0 top-[18%]">LIKE<br />{name}</span>
                <span className="absolute right-[5%] top-[57%] h-4 w-4 rounded-full bg-linear-to-br from-white to-stone-400 shadow-md" />
              </span>
            </button>
          ))}
        </div>

        <div className="mt-12 grid gap-5 text-left md:grid-cols-2">
          <div className={card}>
            <h2 className="mb-4 text-center font-extrabold">HOW IT WORKS</h2>
            {steps.map(([title, desc], i) => (
              <div key={title} className="mb-4 flex gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#e7e3e0] font-bold">{i + 1}</span>
                <p><b>{title}</b><br /><span className="text-sm text-stone-600">{desc}</span></p>
              </div>
            ))}
          </div>
          <div className={card}>
            <h2 className="mb-4 text-center font-extrabold">STAY SAFE</h2>
            <ul className="list-disc space-y-3 pl-5 text-stone-700">
              <li>Be respectful.</li>
              <li>The website does not collect, track, or store anything you share. However, the person you’re chatting with may do so, so avoid sharing any personal information.</li>
              <li>Uncomfortable? Press Next, Skip or Exit anytime.</li>
            </ul>
          </div>
        </div>
      </>)}

      {door && !room && (
        <section className={`${card} mx-auto mt-6 max-w-sm space-y-6 py-10`}>
          <p className="text-lg">Matching in</p>{tag}
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-[6px] border-dotted border-stone-400" />
          <p className="text-stone-600">Finding another Ruby…</p>
          <button className={`${pill} w-full`} onClick={() => go(null)}>Cancel</button>
        </section>
      )}

      {room && (
        <section className="mt-1 flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-2xl border-2 bg-[#f6f2ee] text-left text-sm" style={{ borderColor: color }}>
          <div className="flex items-center justify-between gap-2 border-b border-stone-300 px-3 py-2">
            <div>
              <span className="inline-block rounded-full px-3 py-0.5 text-xs font-bold" style={{ background: color, color: ink }}>LIKE {door}</span>
              <p className="text-[11px] text-stone-600">{ended ? "Disconnected" : "Connected"}</p>
            </div>
            <div className="flex gap-1.5">
              {[["Next", door], ["Skip", door], ["Exit", null]].map(([label, to]) => (
                <button key={label} className="cursor-pointer rounded-full bg-[#e7e3e0] px-3 py-1 text-xs font-semibold" onClick={() => go(to)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-3" aria-live="polite">
            {messages.map((m) => (
              <p key={m.id} className={`max-w-[80%] wrap-break-word rounded-2xl px-3 py-1.5 ${m.sender === me ? "self-end rounded-br-sm" : "self-start rounded-bl-sm bg-[#e7e3e0]"}`} style={m.sender === me ? { background: color, color: ink } : undefined}>{m.body}</p>
            ))}
            {ended && <p className="text-center text-xs text-stone-600">Your partner left the room.</p>}
            <div ref={bottom} />
          </div>
          <form onSubmit={send} className="flex gap-2 px-3">
            <input className="min-w-0 flex-1 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-base" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} disabled={ended} placeholder="Type a message…" aria-label="Message" />
            <button className="shrink-0 cursor-pointer rounded-full px-4 font-semibold disabled:opacity-40" style={{ background: color, color: ink }} disabled={ended}>Send</button>
          </form>
          <div className="py-1.5 text-center">
            {!ended && <button className="cursor-pointer text-[11px] text-stone-500 underline" onClick={report}>Report and block</button>}
          </div>
        </section>
      )}
      {!door && (
        <footer className="mt-10 text-xs text-stone-500">
          <p>This website is 100% human made with no AI-generated code or content. It operates on a peer-to-peer basis, respects your privacy, and does not track, collect, or store your personal data. No unnecessary tracking, no hidden data collection. just a human-built experience.</p>
         <p className="mt-2">
            <a href="https://x.com/genius9n?s=11" target="_blank" rel="noopener noreferrer" className="underline">Made by CIA</a>
          </p>
        </footer>
      )}
    </main>
  );
}