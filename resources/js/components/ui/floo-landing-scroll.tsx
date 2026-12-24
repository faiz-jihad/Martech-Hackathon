import { Link } from '@inertiajs/react';
import {
    BarChart3,
    BookOpen,
    Brain,
    Headphones,
    LayoutGrid,
    Loader2,
    Lock,
    MessageCircle,
    Radio,
    ShieldCheck,
    Sparkles,
    User,
} from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * TEMAN DAFTAR — Floo-inspired landing scroll story.
 * The sky opens on load, the editorial headline lands line by line,
 * then scrolling folds the hero into a calm header and plays the
 * WhatsApp onboarding recovery & integration showcase.
 */
export interface FlooLandingScrollProps {
    className?: string;
}

const W = 1440;
const H = 1036;
const STORY = 2600;
const INTRO = 2.6;
const SPLIT = 0.74;

const CSS = `
.fld{--ink:#141414;--btn:#181818;--olive:#8fa17f;--olive-d:#627e4a;--green:#2d7a46;--red:#9e1b1b;--blue:#2f63c7;--blue-bg:#eaf1fc;--brand:#c62828;position:relative;width:100%;height:100vh;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain;background:#fdfdfd}
.fld::-webkit-scrollbar{display:none}
.fld *{box-sizing:border-box}
.fld-body{width:1440px;height:3636px;margin:0 auto;position:relative;font-family:'Instrument Sans',system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;letter-spacing:-.01em;background:#fdfdfd}
.fld .stage{position:sticky;top:var(--st,0px);width:1440px;height:1036px;overflow:hidden}
.fld .serif{font-family:'Newsreader','Instrument Serif',Georgia,serif;font-variation-settings:'opsz' 72;font-weight:450;letter-spacing:-.04em}
.fld .mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:10px;color:#3d4450;letter-spacing:0}
.fld .sky{position:absolute;inset:0;background:url(/images/hero-sky.jpg) center/cover no-repeat;pointer-events:none}
.fld .grass-fade{position:absolute;left:0;right:0;bottom:0;height:290px;background:linear-gradient(180deg,rgba(247,249,250,0) 0%,rgba(232,240,244,0.72) 55%,rgba(220,231,235,0.92) 100%);z-index:3;pointer-events:none}
.fld .nav{position:absolute;inset:0 0 auto 0;height:110px;z-index:5}
.fld .logo{position:absolute;left:44px;top:36px;display:flex;align-items:center;text-decoration:none}
.fld .logo img{height:38px;width:auto;display:block;object-fit:contain}
.fld .pill{position:absolute;left:50%;transform:translateX(-50%);top:26px;height:56px;padding:4px;display:flex;gap:5px;background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(20,30,40,.08)}
.fld .pb{width:46px;height:48px;border-radius:10px;display:grid;place-items:center;color:#151515;cursor:pointer;transition:background .2s;text-decoration:none;border:0;background:transparent}
.fld .pb:hover{background:#f3f3ef}
.fld .pb.on{background:#1b1b1b;color:#fff}
.fld .pb.soft{background:#f6f6f1}
.fld .wl{position:absolute;right:44px;top:30px;padding:0 22px;height:48px;border-radius:8px;background:#fff;display:grid;place-items:center;font-size:13px;font-weight:500;color:#151515;box-shadow:0 1px 3px rgba(20,30,40,.07);cursor:pointer;text-decoration:none;transition:background .2s}
.fld .wl:hover{background:#f4f4f0}
.fld .hero{position:absolute;left:16px;top:16px;width:1408px;height:1000px;border-radius:38px;overflow:hidden;background:#a7cbe0;z-index:2}
.fld .scene{position:absolute;left:0;top:0;width:1408px;height:1000px;transform-origin:50% 100%}
.fld .badge{position:absolute;left:0;right:0;margin:0 auto;width:max-content;top:172px;height:30px;padding:0 11px;display:flex;align-items:center;gap:7px;background:#fff;border-radius:5px;font-size:11px;font-weight:500;color:#161616;white-space:nowrap;z-index:4;box-shadow:0 1px 2px rgba(20,30,40,.05)}
.fld .badge .mk{width:15px;height:15px;background:var(--brand);color:#fff;display:grid;place-items:center;border-radius:3px}
.fld .h1{position:absolute;left:0;right:0;top:234px;text-align:center;font-size:72px;line-height:78px;color:#111;z-index:4}
.fld .h1 span,.fld .h2 span{display:block}
.fld .cta{position:absolute;left:0;right:0;margin:0 auto;top:498px;width:196px;height:56px;border-radius:9px;background:var(--btn);color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:500;z-index:4;cursor:pointer;text-decoration:none;transition:background .2s}
.fld .cta:hover{background:#2d2d2d}
.fld .h2{position:absolute;left:0;right:0;top:186px;text-align:center;font-size:50px;line-height:54px;color:#121212;z-index:4;opacity:0}
.fld .crm{position:absolute;left:350px;top:625px;width:708px;height:386px;border-radius:27px;background:rgba(246,247,247,.97);z-index:2;box-shadow:0 24px 60px -28px rgba(25,45,65,.38)}
.fld .who{position:absolute;left:26px;top:24px;height:42px;border-radius:22px;background:#fff;display:flex;align-items:center;gap:9px;padding:0 16px 0 8px;box-shadow:0 1px 2px rgba(20,30,40,.05)}
.fld .who img{width:26px;height:26px;object-fit:contain}
.fld .who b{display:block;font-size:10.5px;font-weight:600;line-height:1.15}
.fld .who small{display:block;font-size:9px;color:#8c8c8c;line-height:1.15}
.fld .board{position:absolute;right:28px;top:30px;display:flex;align-items:center;gap:8px;font-size:20px;font-weight:500;letter-spacing:-.025em}
.fld .board em{font-style:normal;color:#9b9b9b}
.fld .sc{position:absolute;background:#fdfdfd;border-radius:12px;box-shadow:0 1px 2px rgba(20,30,40,.04)}
.fld .s1{left:26px;top:92px;width:244px;height:112px}
.fld .s2{left:26px;top:216px;width:244px;height:132px}
.fld .sc .lb{position:absolute;left:13px;top:12px;font-size:11.5px;color:#9e9e9e;font-weight:500}
.fld .sc .ct{position:absolute;right:13px;top:12px;font-size:10px;color:#9e1b1b;font-weight:600;background:#fef2f2;padding:2px 6px;border-radius:4px}
.fld .stage-pills{position:absolute;left:13px;right:13px;top:44px;display:flex;flex-direction:column;gap:8px}
.fld .stage-row{display:flex;align-items:center;justify-content:space-between;font-size:11px;color:#262626}
.fld .stage-dot{display:inline-flex;align-items:center;gap:6px;font-weight:500}
.fld .stage-dot i{width:7px;height:7px;border-radius:50%;display:block}
.fld .rules{position:absolute;left:13px;right:13px;top:44px;display:flex;flex-direction:column;gap:7px;font-size:10.5px;color:#4a4a4a}
.fld .rules span{display:flex;align-items:center;gap:6px}
.fld .avs{position:absolute;left:282px;top:92px;width:54px;height:256px;background:#fdfdfd;border-radius:12px;display:flex;flex-direction:column;align-items:center;padding-top:16px;gap:14px;box-shadow:0 1px 2px rgba(20,30,40,.04)}
.fld .avs i{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:#fff;font-style:normal}
.fld .chat{position:absolute;left:348px;top:92px;width:334px;height:256px;background:#fdfdfd;border-radius:12px;box-shadow:0 1px 2px rgba(20,30,40,.04)}
.fld .msg{position:absolute;background:#f4f4f4;border-radius:10px;padding:10px 12px}
.fld .msg .t{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:600;color:#141414}
.fld .msg .t span{font-weight:400;color:#9e9e9e;font-size:8.5px}
.fld .msg p{font-size:10.5px;margin-top:5px;color:#262626;line-height:1.4}
.fld .msg p b{font-weight:600;color:#9e1b1b}
.fld .lookup{position:absolute;display:flex;align-items:center;gap:5px;height:21px;padding:0 8px;border-radius:10px;background:#f7fbf7;color:#3f7a4c;font-size:9px;font-weight:500;box-shadow:0 0 0 1px #e2eee4;white-space:nowrap}
.fld .found{position:absolute;font-size:10px;color:#2d2d2d;background:#edf8f0;border-radius:10px;padding:10px 12px;line-height:1.4;border:1px solid #d5ecd9}
.fld .found p{overflow:hidden;margin:0}
.fld .cur{position:absolute;left:0;top:0;z-index:6;pointer-events:none;opacity:0}
.fld .cur span{position:absolute;left:13px;top:14px;height:20px;padding:0 8px;border-radius:6px;background:#1c1c1e;color:#fff;font-size:9.5px;font-weight:500;display:flex;align-items:center;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.18)}
.fld .hint{position:absolute;left:0;right:0;margin:0 auto;top:936px;width:24px;height:36px;border:2px solid rgba(25,40,55,.45);border-radius:12px;z-index:5;opacity:0}
.fld .hint i{position:absolute;left:50%;top:7px;width:3px;height:7px;margin-left:-1.5px;border-radius:2px;background:#1c1c1e;animation:fld-wheel 1.6s cubic-bezier(.5,0,.3,1) infinite}
@keyframes fld-wheel{0%{transform:translateY(0);opacity:0}25%{opacity:1}70%{transform:translateY(9px);opacity:0}100%{opacity:0}}
.fld .panel{position:absolute;left:16px;top:415px;width:697px;height:601px;border-radius:34px;background:#fafafa;z-index:1;opacity:0;border:1px solid #ecebe6}
.fld .tabs{position:absolute;left:0;right:0;top:0;height:92px;border-bottom:1.5px solid #ececec}
.fld .tab{position:absolute;top:34px;cursor:pointer;text-decoration:none;background:transparent;border:0;text-align:left;padding:0}
.fld .tab b{display:block;font-size:12.5px;font-weight:600;color:#1a1a1a;transition:color .25s}
.fld .tab small{display:block;margin-top:5px;font-size:10.5px;color:#8d8d8d}
.fld .tab.off b{color:#9c9c9c;font-weight:500}
.fld .bar{position:absolute;bottom:-1.5px;height:2px;overflow:hidden}
.fld .bar i{position:absolute;inset:0 auto 0 0;width:0;background:var(--olive-d);display:block}
.fld .copy{position:absolute;left:40px;right:40px;top:256px}
.fld .copy h3{font-size:52px;line-height:1.05;color:#111;margin:0}
.fld .copy p{margin-top:22px;font-size:15px;line-height:1.6;color:#4a4a4a;max-width:540px}
.fld .copy .btn-row{margin-top:28px;display:flex;align-items:center;gap:12px}
.fld .copy a.primary{height:50px;padding:0 26px;border-radius:9px;background:var(--btn);color:#fff;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:13.5px;font-weight:500;text-decoration:none;transition:background .2s}
.fld .copy a.primary:hover{background:#2d2d2d}
.fld .copy a.secondary{height:50px;padding:0 22px;border-radius:9px;border:1px solid #d4d3cd;background:#fff;color:#141414;display:inline-flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:500;text-decoration:none;transition:border-color .2s}
.fld .copy a.secondary:hover{border-color:#141414}
.fld .footnote{position:absolute;left:40px;right:40px;bottom:28px;font-size:11px;color:#8c8c8c;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #ecebe6;padding-top:14px}
.fld .pic{position:absolute;left:727px;top:415px;width:697px;height:601px;border-radius:38px;overflow:hidden;z-index:1;background:#b8d4e2;opacity:0}
.fld .rock{position:absolute;inset:0;background:url(/images/panel-landscape.jpg) center/cover no-repeat;transform-origin:50% 100%}
.fld .glass{position:absolute;left:162px;top:82px;width:374px;height:352px;border-radius:24px;background:rgba(250,252,252,.86);backdrop-filter:blur(16px);z-index:2;box-shadow:0 20px 50px -26px rgba(30,50,70,.35);border:1px solid rgba(255,255,255,.7)}
.fld .ch{position:absolute;left:22px;top:22px;height:40px;padding:0 7px;display:flex;align-items:center;gap:6px;background:#fff;border-radius:10px;box-shadow:0 1px 2px rgba(20,30,40,.06)}
.fld .ch span{width:28px;height:28px;border-radius:7px;display:grid;place-items:center;color:#161616}
.fld .ch span.on{background:#1b1b1b;color:#fff}
.fld .gav{position:absolute;left:22px;top:88px;width:34px;height:34px;border-radius:50%;background:#1c1c1e;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:600;box-shadow:0 0 0 2px #fff}
.fld .ints{position:absolute;left:128px;top:88px;width:442px;display:grid;grid-template-columns:1fr 1fr;gap:8px;z-index:2}
.fld .int{height:72px;border-radius:10px;background:rgba(255,255,255,.94);display:flex;align-items:center;gap:12px;padding:0 14px;box-shadow:0 2px 6px rgba(30,50,80,.06)}
.fld .int .ic{width:40px;height:40px;border-radius:9px;background:var(--blue-bg);color:var(--blue);display:grid;place-items:center;flex-shrink:0}
.fld .int b{display:block;font-size:13px;font-weight:600;letter-spacing:-.015em;color:#141414}
.fld .int small{display:block;font-size:11px;color:#6e6e6e;margin-top:2px}
.fld .wire{position:absolute;left:348px;top:324px;width:1.5px;height:34px;background:linear-gradient(#94b4ea,#d68f8f);z-index:2;transform-origin:50% 0}
.fld .ai{position:absolute;left:214px;top:358px;width:270px;height:56px;border-radius:13px;padding:2px;background:linear-gradient(90deg,#94b4ea,#e2a4a4);z-index:2}
.fld .ai>div{height:100%;border-radius:11px;background:#fff;display:flex;align-items:center;justify-content:center;gap:18px;padding:0 14px;font-size:11.5px;font-weight:600;color:#141414}
`;

export function FlooLandingScroll({ className = '' }: FlooLandingScrollProps) {
    const boxRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);

    const heroRef = useRef<HTMLElement>(null);
    const sceneRef = useRef<HTMLDivElement>(null);
    const navRef = useRef<HTMLElement>(null);
    const logoRef = useRef<HTMLAnchorElement>(null);
    const badgeRef = useRef<HTMLDivElement>(null);
    const h1Ref = useRef<HTMLHeadingElement>(null);
    const ctaRef = useRef<HTMLAnchorElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);
    const crmRef = useRef<HTMLDivElement>(null);
    const curRef = useRef<HTMLDivElement>(null);
    const spinRef = useRef<HTMLSpanElement>(null);
    const foundRef = useRef<HTMLDivElement>(null);
    const h2Ref = useRef<HTMLHeadingElement>(null);
    const panelRef = useRef<HTMLElement>(null);
    const tabsRef = useRef<HTMLDivElement>(null);
    const tab0Ref = useRef<HTMLButtonElement>(null);
    const tab1Ref = useRef<HTMLButtonElement>(null);
    const bar0Ref = useRef<HTMLElement>(null);
    const bar1Ref = useRef<HTMLElement>(null);
    const copyARef = useRef<HTMLDivElement>(null);
    const copyBRef = useRef<HTMLDivElement>(null);
    const picRef = useRef<HTMLElement>(null);
    const rockRef = useRef<HTMLDivElement>(null);
    const glassRef = useRef<HTMLDivElement>(null);
    const gmsgRef = useRef<HTMLDivElement>(null);
    const glookRef = useRef<HTMLDivElement>(null);
    const spin2Ref = useRef<HTMLSpanElement>(null);
    const gfoundRef = useRef<HTMLDivElement>(null);
    const wireRef = useRef<HTMLDivElement>(null);
    const aiRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const scroller = boxRef.current;
        const page = bodyRef.current;
        if (!scroller || !page) return;

        const fit = () => {
            const z = Math.min(scroller.clientWidth / W, scroller.clientHeight / H) || 1;
            const vh = scroller.clientHeight / z;
            page.style.zoom = String(z);
            page.style.height = `${STORY + Math.max(vh, H)}px`;
            page.style.setProperty('--st', `${Math.max(0, (vh - H) / 2)}px`);
        };
        const ro = new ResizeObserver(fit);
        ro.observe(scroller);
        fit();

        const cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
        const p = (t: number, a: number, b: number) => cl((t - a) / (b - a));
        const eo = (x: number) => 1 - (1 - x) ** 3;
        const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

        const applyBlur = (el: HTMLElement | null, k: number, amt = 14, dy = 0, o?: number) => {
            if (!el) return;
            el.style.opacity = (o == null ? k : k * o).toFixed(3);
            el.style.filter = `blur(${((1 - k) * amt).toFixed(2)}px)`;
            el.style.transform = `translateY(${((1 - k) * 10 + dy).toFixed(2)}px)`;
        };

        const reveal = (el: Element | null | undefined, k: number) => {
            if (!(el instanceof HTMLElement)) return;
            el.style.opacity = k.toFixed(3);
            el.style.maxHeight = `${(k * 56).toFixed(1)}px`;
            el.style.marginTop = el.previousElementSibling ? `${(k * 10).toFixed(1)}px` : '0';
            el.style.filter = `blur(${((1 - k) * 4).toFixed(2)}px)`;
        };

        const h1s = h1Ref.current ? Array.from(h1Ref.current.children) : [];
        const h2s = h2Ref.current ? Array.from(h2Ref.current.children) : [];
        const fps = foundRef.current ? Array.from(foundRef.current.children) : [];
        const gfs = gfoundRef.current ? Array.from(gfoundRef.current.children) : [];
        const ints = Array.from(page.querySelectorAll<HTMLElement>('.int'));

        const render = (t: number, s: number) => {
            const grow = eo(p(t, 0.1, 0.9));
            const collapse = eio(p(s, 0.2, 0.32));

            if (heroRef.current) heroRef.current.style.height = `${(1000 * grow - 636 * collapse).toFixed(1)}px`;
            if (navRef.current) navRef.current.style.opacity = eo(p(t, 0.72, 1)).toFixed(3);
            if (logoRef.current)
                logoRef.current.style.transform = `scale(${(0.86 + 0.14 * eo(p(t, 0.72, 1.15))).toFixed(3)})`;

            const out = 1 - eio(p(s, 0.015, 0.1));
            const lift = -110 * eio(p(s, 0, 0.12));
            applyBlur(badgeRef.current, eo(p(t, 0.95, 1.3)), 14, lift * 1.2, out);
            applyBlur(h1s[0] as HTMLElement, eo(p(t, 1.1, 1.65)), 14, lift, out);
            applyBlur(h1s[1] as HTMLElement, eo(p(t, 1.32, 1.87)), 14, lift * 0.9, out);
            applyBlur(h1s[2] as HTMLElement, eo(p(t, 1.55, 2.1)), 14, lift * 0.8, out);
            applyBlur(ctaRef.current, eo(p(t, 1.85, 2.25)), 14, lift * 0.7, out);

            const up = eo(p(t, 1.3, 2.05));
            const climb = eio(p(s, 0.02, 0.13));
            const sink = eio(p(s, 0.17, 0.24));
            if (crmRef.current) {
                crmRef.current.style.transform = `translateY(${(150 * (1 - up) - 250 * climb + 330 * sink).toFixed(1)}px) scale(${(1 + climb * 0.04).toFixed(4)})`;
                crmRef.current.style.opacity = (up * (1 - p(s, 0.2, 0.25))).toFixed(3);
            }
            if (sceneRef.current) {
                sceneRef.current.style.transform = `scale(${(1 + 0.045 * climb * (1 - collapse)).toFixed(4)})`;
            }

            reveal(fps[1], eo(p(s, 0.07, 0.1)));
            reveal(fps[2], eo(p(s, 0.1, 0.13)));
            if (spinRef.current) spinRef.current.style.transform = `rotate(${(s * 2400).toFixed(0)}deg)`;

            const ck = eio(p(s, 0.05, 0.16));
            if (curRef.current) {
                curRef.current.style.opacity = (eo(p(s, 0.04, 0.07)) * (1 - p(s, 0.17, 0.2))).toFixed(3);
                curRef.current.style.transform = `translate(${(630 - 94 * ck).toFixed(1)}px,${(38 + 258 * ck).toFixed(1)}px)`;
            }
            if (hintRef.current) {
                hintRef.current.style.opacity = (p(t, 2.2, 2.6) * (1 - p(s, 0, 0.015))).toFixed(3);
            }

            if (h2Ref.current) h2Ref.current.style.opacity = s > 0.27 ? '1' : '0';
            applyBlur(h2s[0] as HTMLElement, eo(p(s, 0.28, 0.33)));
            applyBlur(h2s[1] as HTMLElement, eo(p(s, 0.3, 0.35)));

            const pk = eo(p(s, 0.32, 0.4));
            if (picRef.current) {
                picRef.current.style.opacity = pk.toFixed(3);
                picRef.current.style.filter = `blur(${((1 - pk) * 10).toFixed(2)}px) brightness(${(1 + (1 - pk) * 0.25).toFixed(3)})`;
            }
            if (panelRef.current) panelRef.current.style.opacity = eo(p(s, 0.34, 0.4)).toFixed(3);
            if (tabsRef.current) tabsRef.current.style.opacity = eo(p(s, 0.36, 0.42)).toFixed(3);

            const sw = eio(p(s, SPLIT - 0.035, SPLIT + 0.035));
            const ak = eo(p(s, 0.38, 0.44));
            if (copyARef.current) {
                copyARef.current.style.opacity = (ak * (1 - sw)).toFixed(3);
                copyARef.current.style.transform = `translateY(${((1 - ak) * 10 - sw * 14).toFixed(1)}px)`;
                copyARef.current.style.filter = `blur(${((1 - ak) * 6 + sw * 8).toFixed(2)}px)`;
                copyARef.current.style.pointerEvents = sw > 0.5 ? 'none' : 'auto';
            }
            if (copyBRef.current) {
                copyBRef.current.style.opacity = sw.toFixed(3);
                copyBRef.current.style.transform = `translateY(${((1 - sw) * 14).toFixed(1)}px)`;
                copyBRef.current.style.filter = `blur(${((1 - sw) * 8).toFixed(2)}px)`;
                copyBRef.current.style.pointerEvents = sw > 0.5 ? 'auto' : 'none';
            }
            tab0Ref.current?.classList.toggle('off', sw > 0.5);
            tab1Ref.current?.classList.toggle('off', sw <= 0.5);

            const gk = eo(p(s, 0.4, 0.47));
            const go = 1 - sw;
            if (glassRef.current) {
                glassRef.current.style.opacity = (gk * go).toFixed(3);
                glassRef.current.style.transform = `translateY(${((1 - gk) * 16).toFixed(1)}px) scale(${(0.97 + gk * 0.03 - sw * 0.03).toFixed(4)})`;
                glassRef.current.style.filter = `blur(${((1 - gk) * 8 + sw * 8).toFixed(2)}px)`;
            }
            applyBlur(gmsgRef.current, eo(p(s, 0.45, 0.49)), 6, -2);
            applyBlur(glookRef.current, eo(p(s, 0.5, 0.53)), 6, -4);
            const fk = eo(p(s, 0.54, 0.58));
            if (gfoundRef.current) {
                gfoundRef.current.style.opacity = fk.toFixed(3);
                gfoundRef.current.style.transform = `translateY(${((1 - fk) * 8).toFixed(1)}px)`;
            }
            reveal(gfs[1], eo(p(s, 0.59, 0.63)));
            reveal(gfs[2], eo(p(s, 0.64, 0.68)));
            if (spin2Ref.current) spin2Ref.current.style.transform = `rotate(${(s * 2400).toFixed(0)}deg)`;

            for (let i = 0; i < ints.length; i++) {
                const el = ints[i];
                const k = eo(p(s, SPLIT + 0.02 + i * 0.022, SPLIT + 0.09 + i * 0.022));
                el.style.opacity = k.toFixed(3);
                el.style.transform = `translateY(${((1 - k) * 14).toFixed(1)}px) scale(${(0.96 + k * 0.04).toFixed(4)})`;
                el.style.filter = `blur(${((1 - k) * 6).toFixed(2)}px)`;
            }
            const wk = eo(p(s, 0.9, 0.94));
            if (wireRef.current) {
                wireRef.current.style.opacity = wk.toFixed(3);
                wireRef.current.style.transform = `scaleY(${wk.toFixed(3)})`;
            }
            const mk = eo(p(s, 0.92, 0.98));
            if (aiRef.current) {
                aiRef.current.style.opacity = mk.toFixed(3);
                aiRef.current.style.transform = `translateY(${((1 - mk) * 10).toFixed(1)}px)`;
                aiRef.current.style.filter = `blur(${((1 - mk) * 6).toFixed(2)}px)`;
            }

            if (bar0Ref.current) {
                bar0Ref.current.style.width = `${(p(s, 0.4, SPLIT) * 100).toFixed(2)}%`;
                bar0Ref.current.style.background = sw > 0.5 ? 'var(--olive)' : 'var(--olive-d)';
            }
            if (bar1Ref.current) bar1Ref.current.style.width = `${(p(s, SPLIT, 1) * 100).toFixed(2)}%`;
            if (rockRef.current) rockRef.current.style.transform = `scale(${(1 + 0.04 * p(s, 0.4, 1)).toFixed(4)})`;
        };

        const t0 = performance.now();
        let sT = 0;
        let sC = 0;
        let raf = 0;

        const maxScroll = () => Math.max(1, scroller.scrollHeight - scroller.clientHeight);

        const tick = (now: number) => {
            const t = (now - t0) / 1000;
            sT = cl(scroller.scrollTop / maxScroll());
            sC += (sT - sC) * 0.12;
            if (Math.abs(sT - sC) < 0.0003) sC = sT;
            render(t, sC);
            raf = t < INTRO || sC !== sT ? requestAnimationFrame(tick) : 0;
        };

        const wake = () => {
            if (!raf) raf = requestAnimationFrame(tick);
        };

        const scrollToStory = (progress: number) => {
            scroller.scrollTo({ top: progress * maxScroll(), behavior: 'smooth' });
        };

        const onTab0 = () => scrollToStory(0.64);
        const onTab1 = () => scrollToStory(0.99);

        scroller.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('resize', wake);
        tab0Ref.current?.addEventListener('click', onTab0);
        tab1Ref.current?.addEventListener('click', onTab1);

        raf = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            scroller.removeEventListener('scroll', wake);
            window.removeEventListener('resize', wake);
            tab0Ref.current?.removeEventListener('click', onTab0);
            tab1Ref.current?.removeEventListener('click', onTab1);
        };
    }, []);

    return (
        <div ref={boxRef} className={`fld ${className}`}>
            <style>{CSS}</style>
            <div ref={bodyRef} className="fld-body">
                <div className="stage">
                    {/* Hero Card that opens on load and folds on scroll */}
                    <section ref={heroRef} className="hero">
                        <div ref={sceneRef} className="scene">
                            <div className="sky" />

                            {/* Floating WhatsApp Recovery Card rising behind horizon */}
                            <div ref={crmRef} className="crm">
                                <div className="who">
                                    <img src="/images/teman-daftar-mark.png" alt="TEMAN DAFTAR" />
                                    <div>
                                        <b>TEMAN DAFTAR</b>
                                        <small>Onboarding Recovery</small>
                                    </div>
                                </div>
                                <div className="board">
                                    <em>Tahap:</em> e-KYC
                                </div>

                                <div className="sc s1">
                                    <span className="lb">Titik Hambatan</span>
                                    <span className="ct">SANDBOX</span>
                                    <div className="stage-pills">
                                        <div className="stage-row">
                                            <span className="stage-dot">
                                                <i style={{ background: '#9e1b1b' }} />
                                                Selfie &amp; e-KYC
                                            </span>
                                            <span>Prioritas Tinggi</span>
                                        </div>
                                        <div className="stage-row">
                                            <span className="stage-dot">
                                                <i style={{ background: '#b45309' }} />
                                                Profil Risiko &amp; NPWP
                                            </span>
                                            <span>Panduan Netral</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="sc s2">
                                    <span className="lb">Gerbang Kepatuhan</span>
                                    <div className="rules">
                                        <span>
                                            <ShieldCheck size={12} color="#2d7a46" /> Tanpa KTP / OTP di WhatsApp
                                        </span>
                                        <span>
                                            <Lock size={12} color="#2d7a46" /> SimInvest tetap aplikasi resmi
                                        </span>
                                        <span>
                                            <Headphones size={12} color="#2f63c7" /> AI berhenti saat handoff CS
                                        </span>
                                    </div>
                                </div>

                                <div className="avs">
                                    <i style={{ background: '#1c1c1e' }}>
                                        <MessageCircle size={14} />
                                    </i>
                                    <i style={{ background: '#9e1b1b' }}>
                                        <Sparkles size={14} />
                                    </i>
                                    <i style={{ background: '#2f63c7' }}>
                                        <Brain size={14} />
                                    </i>
                                    <i style={{ background: '#2d7a46' }}>
                                        <Headphones size={14} />
                                    </i>
                                </div>

                                <div className="chat">
                                    <div className="msg" style={{ left: 14, top: 14, width: 306 }}>
                                        <div className="t">
                                            Calon Investor <span>#ekyc-selfie</span>
                                        </div>
                                        <p>
                                            <b>@temandaftar</b> selfie e-KYC saya gagal terus, harus bagaimana?
                                        </p>
                                    </div>
                                    <div className="lookup" style={{ right: 14, top: 82 }}>
                                        <span ref={spinRef} style={{ display: 'grid', placeItems: 'center' }}>
                                            <Loader2 size={10} />
                                        </span>
                                        Membaca KB Resmi
                                    </div>
                                    <div ref={foundRef} className="found" style={{ left: 32, top: 112, width: 288 }}>
                                        <p>Baik, mari kita coba satu per satu di aplikasi resmi SimInvest:</p>
                                        <p>
                                            1. Pastikan cahaya cukup, lepas kacamata atau topi, dan posisikan wajah
                                            lurus.
                                        </p>
                                        <p>Jika masih terkendala, balas CS untuk terhubung ke petugas.</p>
                                    </div>
                                </div>

                                <div ref={curRef} className="cur">
                                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                        <path
                                            d="M2 1.5l11.5 6.2-5.2 1.3-2.4 4.9z"
                                            fill="#9e1b1b"
                                            stroke="#fff"
                                            strokeWidth="1.2"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                    <span>TEMAN DAFTAR</span>
                                </div>
                            </div>

                            <div className="grass-fade" />
                        </div>

                        {/* Sticky Top Navigation inside Hero */}
                        <nav ref={navRef} className="nav" aria-label="Navigasi utama">
                            <Link ref={logoRef} href="/" className="logo">
                                <img src="/images/teman-daftar-logo.png" alt="TEMAN DAFTAR" />
                            </Link>

                            <div className="pill">
                                <Link href="/" className="pb on" aria-label="Beranda" title="Beranda">
                                    <LayoutGrid size={17} />
                                </Link>
                                <Link
                                    href="/simulator/whatsapp"
                                    className="pb"
                                    aria-label="Percakapan"
                                    title="Percakapan"
                                >
                                    <MessageCircle size={17} />
                                </Link>
                                <Link href="/dashboard" className="pb" aria-label="Laporan" title="Dashboard">
                                    <BarChart3 size={17} />
                                </Link>
                                <Link href="/settings" className="pb" aria-label="Pengaturan" title="Pengaturan">
                                    <ShieldCheck size={17} />
                                </Link>
                                <Link href="/login" className="pb soft" aria-label="Akun" title="Masuk">
                                    <User size={17} />
                                </Link>
                            </div>

                            <Link href="/login" className="wl">
                                Masuk Portal
                            </Link>
                        </nav>

                        <div ref={badgeRef} className="badge">
                            <span className="mk">
                                <Sparkles size={9} />
                            </span>
                            <span className="mono">MARTECH HACK@THON 2026 · SimInvest × 1ENGAGE | Meta</span>
                        </div>

                        <h1 ref={h1Ref} className="h1 serif">
                            <span>Pendamping onboarding</span>
                            <span>untuk calon investor &amp; tim CS.</span>
                            <span>Pulih bersama, terukur.</span>
                        </h1>

                        <Link ref={ctaRef} href="/login" className="cta">
                            Mulai Demo Prototype
                        </Link>

                        <div ref={hintRef} className="hint" aria-hidden="true">
                            <i />
                        </div>

                        <h2 ref={h2Ref} className="h2 serif">
                            <span>Intelijen pemulihan onboarding,</span>
                            <span>langsung di balik WhatsApp.</span>
                        </h2>
                    </section>

                    {/* Left Story Panel */}
                    <section ref={panelRef} className="panel">
                        <div ref={tabsRef} className="tabs">
                            <button ref={tab0Ref} type="button" className="tab" style={{ left: 40 }}>
                                <b>Recovery AI</b>
                                <small>Panduan adaptif &amp; KB resmi</small>
                            </button>
                            <button ref={tab1Ref} type="button" className="tab off" style={{ left: 224 }}>
                                <b>Integrasi</b>
                                <small>WhatsApp, Webhook &amp; ML</small>
                            </button>
                            <Link href="/dashboard" className="tab off" style={{ left: 404 }}>
                                <b>Dashboard</b>
                                <small>Ringkasan &amp; kasus</small>
                            </Link>
                            <Link href="/settings" className="tab off" style={{ left: 544 }}>
                                <b>Kepatuhan</b>
                                <small>Status &amp; STOP</small>
                            </Link>

                            <div className="bar" style={{ left: 0, width: 204 }}>
                                <i ref={bar0Ref} />
                            </div>
                            <div className="bar" style={{ left: 204, width: 180 }}>
                                <i ref={bar1Ref} />
                            </div>
                        </div>

                        <div ref={copyARef} className="copy">
                            <h3 className="serif">Recovery AI</h3>
                            <p>
                                Mendeteksi hambatan e-KYC, profil risiko, maupun NPWP secara kontekstual. Memberikan
                                panduan sederhana dari knowledge base resmi, dan berhenti otomatis begitu petugas CS
                                mengambil alih kasus atau pengguna mengirim STOP.
                            </p>
                            <div className="btn-row">
                                <Link href="/login" className="primary">
                                    Coba Simulasi WhatsApp
                                </Link>
                                <Link href="/dashboard" className="secondary">
                                    Lihat Dashboard
                                </Link>
                            </div>
                        </div>

                        <div ref={copyBRef} className="copy">
                            <h3 className="serif">Integrasi &amp; Transparansi</h3>
                            <p>
                                Menghubungkan event onboarding mock, adapter WhatsApp sandbox, mesin aturan
                                deterministik, serta sidecar ML berbasis data sintetis. Meta Business Agent ditandai
                                jujur sebagai belum terhubung hingga akses resmi perusahaan tersedia.
                            </p>
                            <div className="btn-row">
                                <Link href="/settings" className="primary">
                                    Cek Status Integrasi
                                </Link>
                                <Link href="/login" className="secondary">
                                    Masuk Portal
                                </Link>
                            </div>
                        </div>

                        <div className="footnote">
                            <span>PT Sinarmas Sekuritas / SimInvest · Prototipe Sandbox</span>
                            <span>Zero-PII · Tanpa klaim performa produksi</span>
                        </div>
                    </section>

                    {/* Right Nordic Backdrop Visual Panel */}
                    <section ref={picRef} className="pic">
                        <div ref={rockRef} className="rock" />

                        <div ref={glassRef} className="glass">
                            <div className="ch">
                                <span className="on">
                                    <MessageCircle size={13} />
                                </span>
                                <span>
                                    <Sparkles size={13} />
                                </span>
                                <span>
                                    <BookOpen size={13} />
                                </span>
                                <span>
                                    <ShieldCheck size={13} />
                                </span>
                                <span>
                                    <Headphones size={13} />
                                </span>
                            </div>

                            <span className="gav">CI</span>

                            <div
                                ref={gmsgRef}
                                className="msg"
                                style={{ left: 66, top: 88, width: 286, background: '#fff' }}
                            >
                                <div className="t">
                                    Calon Investor <span>#profil-risiko</span>
                                </div>
                                <p>
                                    <b>@temandaftar</b> saya bingung harus pilih profil risiko yang mana?
                                </p>
                            </div>

                            <div ref={glookRef} className="lookup" style={{ right: 22, top: 158 }}>
                                <span ref={spin2Ref} style={{ display: 'grid', placeItems: 'center' }}>
                                    <Loader2 size={10} />
                                </span>
                                Verifikasi netralitas KB
                            </div>

                            <div ref={gfoundRef} className="found" style={{ left: 66, top: 190, width: 286 }}>
                                <p>Saya bantu jelaskan artinya secara netral tanpa mengarahkan pilihan Anda.</p>
                                <p>Profil risiko menggambarkan kenyamanan Anda terhadap fluktuasi investasi.</p>
                                <p>Silakan pilih jawaban sesuai kondisi Anda di aplikasi resmi SimInvest.</p>
                            </div>
                        </div>

                        <div>
                            <div className="ints">
                                <div className="int">
                                    <span className="ic">
                                        <MessageCircle size={18} />
                                    </span>
                                    <div>
                                        <b>WhatsApp Adapter</b>
                                        <small>SANDBOX · Simulator</small>
                                    </div>
                                </div>
                                <div className="int">
                                    <span className="ic">
                                        <Radio size={18} />
                                    </span>
                                    <div>
                                        <b>SimInvest Webhook</b>
                                        <small>MOCK · Idempotent</small>
                                    </div>
                                </div>
                                <div className="int">
                                    <span className="ic">
                                        <BookOpen size={18} />
                                    </span>
                                    <div>
                                        <b>Knowledge Base</b>
                                        <small>Artikel disetujui</small>
                                    </div>
                                </div>
                                <div className="int">
                                    <span className="ic">
                                        <Brain size={18} />
                                    </span>
                                    <div>
                                        <b>ML Drop-off Sidecar</b>
                                        <small>Data sintetis</small>
                                    </div>
                                </div>
                                <div className="int">
                                    <span className="ic">
                                        <Headphones size={18} />
                                    </span>
                                    <div>
                                        <b>CS Handoff</b>
                                        <small>Copilot 6-poin</small>
                                    </div>
                                </div>
                                <div className="int">
                                    <span className="ic">
                                        <ShieldCheck size={18} />
                                    </span>
                                    <div>
                                        <b>Meta Business Agent</b>
                                        <small>Belum terhubung</small>
                                    </div>
                                </div>
                            </div>

                            <div ref={wireRef} className="wire" />

                            <div ref={aiRef} className="ai">
                                <div>
                                    <Sparkles size={16} color="#9e1b1b" />
                                    <span>Gemini + Rules Engine</span>
                                    <Lock size={14} color="#2d7a46" />
                                </div>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

export default FlooLandingScroll;
