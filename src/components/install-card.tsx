"use client";

import { useEffect, useState } from "react";
import { Check, Download, MoreVertical, PlusSquare, Smartphone } from "lucide-react";
import { Button, Modal } from "@/components/ui";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

export function InstallCard() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      setInstalled(window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
      setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    });
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt); };
    const complete = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", complete);
    return () => { window.removeEventListener("beforeinstallprompt", capture); window.removeEventListener("appinstalled", complete); };
  }, []);
  async function install() {
    if (prompt) {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setPrompt(null);
    } else setHelp(true);
  }
  return <section className="panel settings-section install-section"><div className="settings-section-heading"><span className="settings-icon"><Smartphone size={19} /></span><div><h2>Install AJ Saloon</h2><p>Use it like a native app, with a cached offline workspace.</p></div></div><div className="install-content"><div className="install-benefits"><span><Check size={14} />Home-screen icon</span><span><Check size={14} />Full-screen experience</span><span><Check size={14} />Offline records & sync queue</span></div><Button variant={installed ? "secondary" : "primary"} onClick={install} disabled={installed}>{installed ? <><Check size={16} />Installed</> : <><Download size={16} />Install app</>}</Button></div>
    {help && <Modal title="Install on this device" eyebrow="One-time setup" onClose={() => setHelp(false)}><div className="install-instructions">{ios ? <><div><PlusSquare size={21} /><p><strong>On iPhone or iPad</strong>Open AJ Saloon in Safari, tap <b>Share</b>, then choose <b>Add to Home Screen</b>. Confirm with Add.</p></div><p className="subtle-note">Apple handles installation through Safari, so no automatic install prompt is shown.</p></> : <><div><MoreVertical size={21} /><p><strong>From your browser menu</strong>Open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>. If unavailable, open the site in Chrome, Edge, or Samsung Internet over HTTPS.</p></div><p className="subtle-note">If you just dismissed the prompt, reload the page or use the browser menu to try again.</p></>}</div><div className="form-actions"><Button onClick={() => setHelp(false)}>Got it</Button></div></Modal>}
  </section>;
}
