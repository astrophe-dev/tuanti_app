import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import panda from "./panda.svg?raw";

export function Panda({ cheer = 0 }: { cheer?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(ref);
      gsap.to(q(".hwrap"), {
        y: -6,
        repeat: -1,
        yoyo: true,
        duration: 1.8,
        ease: "sine.inOut",
      });
      gsap
        .to(q(".heyes"), {
          scaleY: 0.06,
          svgOrigin: "200 198",
          duration: 0.095,
          yoyo: true,
          repeat: 1,
        })
        .repeatDelay(0);
      gsap
        .timeline({ repeat: -1, repeatDelay: 4.7 })
        .to(
          q(".heyes"),
          {
            scaleY: 0.04,
            svgOrigin: "200 198",
            duration: 0.08,
            repeat: 1,
            yoyo: true,
          },
          2.4,
        );
      gsap.to(q(".sprout"), {
        svgOrigin: "200 80",
        rotation: 9,
        duration: 1.1,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
      gsap
        .timeline({ repeat: -1, repeatDelay: 5 })
        .to(q(".arm-r"), {
          svgOrigin: "272 336",
          rotation: 16,
          ease: "sine.inOut",
          duration: 0.25,
          repeat: 3,
          yoyo: true,
        });
    });
    return () => motion.revert();
  }, []);
  useLayoutEffect(() => {
    if (cheer && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const jump = gsap
        .timeline()
        .to(ref.current, { scaleY: 0.92, duration: 0.09 })
        .to(ref.current, { scaleY: 1, y: -14, duration: 0.16 })
        .to(ref.current, { y: 0, duration: 0.32, ease: "bounce.out" });
      return () => {
        jump.revert();
      };
    }
  }, [cheer]);
  return (
    <div className="panda" ref={ref} aria-label="Tuántuan the panda" role="img">
      <div aria-hidden dangerouslySetInnerHTML={{ __html: panda }} />
    </div>
  );
}
const icons = {
  play: "M7 4L20 12 7 20Z",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  grid: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
  user: "M5 21V19A7 6 0 0 1 19 19V21M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7",
  back: "M20 12H4L11 5M4 12L11 19",
  lock: "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 15V17",
  leaf: "M12 21Q12 8 3 5Q3 15 12 15M12 13Q12 3 22 3Q21 13 12 13",
  sound: "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19",
  rain: "M6 14A5 5 0 1 1 7 4A6 6 0 0 1 18 7A4 4 0 0 1 18 15M8 17L6 21M13 15L11 19M17 18L15 22",
  star: "M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z",
  next: "M4 12H20L13 5M20 12L13 19",
  check: "M4 13L9 18 20 6",
  close: "M6 6L18 18M18 6L6 18",
};
export function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg className="icon" aria-hidden viewBox="0 0 24 24">
      <path
        d={icons[name]}
        fill={name === "play" ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Valley() {
  return (
    <svg
      className="valley"
      aria-hidden
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#9ce2e3" />
          <stop offset=".53" stopColor="#fff5cd" />
          <stop offset="1" stopColor="#a9e3b9" />
        </linearGradient>
        <linearGradient id="hill" x2="0" y2="1">
          <stop stopColor="#4caea1" />
          <stop offset="1" stopColor="#a4d9b4" />
        </linearGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor="#ade5cf" />
          <stop offset="1" stopColor="#57c6b1" />
        </linearGradient>
        <g id="cloud" fill="#fffef0">
          <path d="M0 0Q-8-14 37-15C47-41 62-39 81-36C100-104 200-106 207-46Q253-54 263-20Q313-26 315 0Z" />
          <rect x="60" y="10" width="180" height="7" rx="4" />
        </g>
        <g id="bush">
          <path d="M0 0Q-39-26-65-18Q-60-3 0 0Q-54-16-56-54Q-26-53 0 0Q-28-59-6-81Q14-57 0 0Q6-67 39-62Q37-39 0 0Q43-39 68-22Q49-3 0 0" />
        </g>
        <g id="tower">
          <path fill="#bc7960" d="M-32 0V-146H32V0" />
          <path
            stroke="#ffd898"
            strokeWidth="8"
            strokeDasharray="10 7"
            d="M0-10V-144M-18-10V-140M18-10V-140"
          />
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              fill="#27665d"
              transform={`translate(0 ${-25 - 40 * i}) scale(${1 - i * 0.11} 1)`}
              d="M-68-17Q-43-8 0-40Q43-8 68-17Q58 1 0 0Q-58 1-68-17"
            />
          ))}
          <path d="M0-180V-202" stroke="#286459" strokeWidth="5" />
        </g>
      </defs>
      <path fill="url(#sky)" d="M0 0H1440V900H0Z" />
      <circle cx="1050" cy="230" r="134" fill="#fff7cc" opacity=".45" />
      <circle cx="1050" cy="230" r="107" fill="#fff8c4" />
      <g opacity=".8">
        <use href="#cloud" transform="translate(45 211) scale(.85)" />
        <use href="#cloud" transform="translate(640 151) scale(.48)" />
        <use href="#cloud" transform="translate(1104 293) scale(1.2)" />
      </g>
      <path
        fill="#aad8c1"
        d="M0 520Q140 335 228 366T426 468C564 418 567 228 634 263S746 467 816 407Q968 230 1036 376T1175 449Q1377 185 1440 206V690H0Z"
      />
      <path
        fill="url(#hill)"
        d="M0 279C123 234 143 508 230 481S331 338 393 439S528 594 690 487S790 385 926 491S1092 500 1192 380S1327 449 1440 283V637H0Z"
      />
      <path d="M0 544Q204 492 427 560T818 555T1440 515V650H0Z" fill="#3b9985" />
      <use href="#tower" transform="translate(1267 514) scale(.84)" />
      <path
        fill="#277764"
        d="M980 602Q1138 534 1224 514T1440 485V637H990ZM0 478Q145 430 283 611H0Z"
      />
      <path fill="url(#lake)" d="M0 607H1440V900H0Z" />
      {Array.from({ length: 32 }, (_, i) => (
        <rect
          key={i}
          x={(i * 237) % 1440}
          y={618 + ((i * i * 7) % 190)}
          width={30 + ((i * 13) % 100)}
          height="4"
          rx="2"
          fill="#f9ffe6"
          opacity=".52"
        />
      ))}
      <g fill="none" stroke="#39776c" strokeWidth="4" strokeLinecap="round">
        <path d="M850 208q13-4 21 7q4-13 21-15M795 231q11-3 18 6q5-10 15-10M881 255q10-3 17 6q3-10 14-10" />
      </g>
      <path fill="#8fc868" d="M0 677Q250 644 552 773Q811 803 1440 651V900H0Z" />
      <path fill="#449865" d="M0 694Q242 719 426 805T890 823T1440 716V900H0Z" />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? "translate(1440 0) scale(-1 1)" : ""}>
          <path
            fill="#1b6858"
            d="M0 523Q91 562 132 737Q269 700 282 819Q455 767 548 900H0Z"
          />
          {Array.from({ length: 12 }, (_, j) => (
            <use
              href="#bush"
              key={j}
              fill={["#154f46", "#2b8264", "#5bad65"][j % 3]}
              transform={`translate(${j * 39} ${682 + Math.sqrt(j) * 70}) rotate(${(j * 31) % 68}) scale(${1.9 - j * 0.08})`}
            />
          ))}
          <g stroke="#286b54" strokeWidth="17">
            <path d="M30 730Q86 455 15 0M57 728Q98 429 173-40" />
          </g>
          {[40, 115, 295, 422].map((y, k) => (
            <use
              key={k}
              href="#bush"
              fill="#267661"
              transform={`translate(${k % 2 ? 62 : 148} ${y}) rotate(116) scale(1.8 .9)`}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
