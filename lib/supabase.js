import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

function getCaptchaToken() {
  return new Promise((resolve, reject) => {
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:50";
    document.body.append(box);
    const fail = () => { box.remove(); reject(new Error("captcha")); };
    const render = () => window.turnstile.render(box, {
      sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      callback: (token) => { box.remove(); resolve(token); },
      "error-callback": fail,
    });
    if (window.turnstile) return render();
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = render;
    script.onerror = () => { script.remove(); fail(); };
    document.head.append(script);
  });
}

export async function getUserId() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const captchaToken = await getCaptchaToken();
  const res = await supabase.auth.signInAnonymously({ options: { captchaToken } });
  if (res.error) throw res.error;
  return res.data.user.id;
}
