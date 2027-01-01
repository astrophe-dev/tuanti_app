import { useId } from "react";

// Original cut-paper portraits. Identity comes from the pass, never the silhouette.
const coats = [
  "#d5a154",
  "#315b63",
  "#974439",
  "#817b9c",
  "#c9bda4",
  "#597568",
];
const skin = ["#db926d", "#a8644c", "#e5aa80", "#a26044", "#bc7d5d", "#e4af91"];
const hair = ["#27202a", "#201d27", "#4e2928", "#201b24", "#493a35", "#211c27"];
const cuts = [
  "M43 144Q21 101 43 58Q55 25 92 35Q118 38 121 69Q94 69 78 52Q76 76 55 88L70 143Z",
  "M47 87Q26 63 46 52Q38 34 61 35Q66 16 83 30Q100 16 106 32Q130 25 122 51Q122 64 93 59L73 56L63 84Z",
  "M39 139Q29 82 39 61Q40 35 75 30Q125 28 125 77L101 72L88 50Q81 85 58 83L61 144Z",
  "M43 99L36 70Q38 26 73 28Q101 18 121 45Q129 56 117 68L104 54L74 61L59 87Z",
  "M42 111Q28 39 67 35Q107 21 122 57Q108 66 97 56L86 47Q82 69 59 80L57 111Z",
  "M39 99Q19 78 39 61Q31 43 49 43Q54 16 72 30Q96 12 104 33Q130 25 119 53Q118 69 103 52Q82 69 65 66L60 93Z",
];
export function Portrait({ person }: { person: number }) {
  const i = person % 6,
    c = coats[i],
    s = skin[i],
    h = hair[i],
    flip = i % 2 === 1;
  return (
    <svg className="portrait" viewBox="0 0 160 194" aria-hidden="true">
      <g transform={flip ? "translate(160 0) scale(-1 1)" : undefined}>
        {i === 4 && <circle cx="46" cy="43" r="22" fill={h} />}
        {i === 0 && <path fill={h} d="M113 54Q132 117 145 154L74 164L74 58Z" />}
        <path fill={s} d="M55 87L53 129L32 145L88 175L119 146L94 132L93 90Z" />
        <path
          fill="#532b31"
          opacity=".61"
          d="M52 125L55 86L93 104L94 133L84 146Z"
        />
        <path
          fill={s}
          d="M55 56Q81 25 112 52L117 78L113 83L122 97L114 100L112 114Q105 129 86 123L62 107Q46 107 44 89L51 81Z"
        />
        <path
          fill="#f6c498"
          opacity=".72"
          d="M92 58L112 58L117 78L113 83L122 97L107 97L102 93L106 79Z"
        />
        <path
          fill="#783636"
          opacity=".36"
          d="M65 62L101 59L84 78L86 90L74 99L91 122L66 110L56 90Z"
        />
        <path d={cuts[i]} fill={h} />
        <path
          d="M42 64Q52 28 84 34"
          stroke="#eda665"
          strokeWidth="2.5"
          opacity=".75"
          fill="none"
        />
        <path fill={s} d="M63 85C42 66 46 109 66 102Z" />
        <path
          d="M54 88Q61 85 61 97"
          stroke="#814532"
          strokeWidth="2"
          fill="none"
        />
        <path
          fill="#2c2026"
          d="M87 75Q100 68 108 77L102 76L87 79ZM86 84Q96 79 105 84L101 85Q99 92 95 85Z"
        />
        <path
          d="M102 107Q107 109 113 106"
          stroke="#753936"
          strokeWidth="2"
          fill="none"
        />
        {i === 3 && (
          <path
            d="M69 96Q83 114 96 114L112 110Q108 140 82 122Z"
            fill={h}
            opacity=".78"
          />
        )}
        {(i === 1 || i === 4) && (
          <g stroke="#362331" strokeWidth="2.4" fill="none">
            <circle cx="97" cy="85" r="13" />
            <path d="M84 82L58 78M110 81H118" />
          </g>
        )}
        {i % 2 === 0 && (
          <path d="M58 101v13" stroke="#ffd58b" strokeWidth="3" />
        )}
        <path
          d="M4 201L10 158Q12 147 48 131L55 120L88 153L99 128L134 148Q146 154 158 201Z"
          fill={c}
        />
        <path d="M55 120L88 153L99 128L110 139L97 194L81 194Z" fill="#202a32" />
        <path
          d="M53 122L35 151L53 156L46 166L84 194L84 160Z"
          fill="#fff4dd"
          opacity=".33"
        />
        <path
          d="M110 136L124 154L112 160L119 166L98 194Z"
          fill="#172735"
          opacity=".4"
        />
        <path
          d="M7 194L11 161Q12 149 44 134"
          stroke="#ffcf8b"
          strokeWidth="3"
          fill="none"
        />
        <path d="M25 161L33 194H13Z" fill="#122439" opacity=".3" />
        {i === 5 && (
          <path
            d="M50 122L98 137L112 132L106 152L57 144L39 129Z"
            fill="#bc4930"
          />
        )}
      </g>
    </svg>
  );
}
export function Skyline({ scene = 0 }: { scene?: number }) {
  const uid = useId().replace(/:/g, "");
  const shades = [
    ["#3d435b", "#e99168"],
    ["#183446", "#819b92"],
    ["#302838", "#b76554"],
  ][scene];
  return (
    <svg
      className="skyline"
      aria-hidden="true"
      viewBox="0 0 800 380"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={uid} x2="0" y2="1">
          <stop stopColor={shades[0]} />
          <stop offset=".75" stopColor={shades[1]} />
        </linearGradient>
        <radialGradient id={uid + "lamp"}>
          <stop stopColor="#ffe3a4" stopOpacity=".48" />
          <stop offset="1" stopColor="#ffe3a4" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={uid + "light"}
          width="32"
          height="29"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#f7bf79" d="M4 3h5v7H4zm13 15h6v7h-6z" />
          <path fill="#7ab7ab" d="M23 3h4v7h-4z" />
        </pattern>
      </defs>
      <rect width="800" height="380" fill={`url(#${uid})`} />
      <circle cx="465" cy="95" r="39" fill="#ffe4ae" />
      <circle cx="465" cy="95" r="150" fill={`url(#${uid}lamp)`} />
      {Array.from({ length: 26 }, (_, k) => {
        const y = 92 + ((k * 79) % 137);
        return (
          <g key={k} opacity={k % 3 === 1 ? 0.48 : 0.78}>
            <rect x={k * 32} y={y} width="38" height="265" fill="#213546" />
            <rect
              x={k * 32}
              y={y + 9}
              width="33"
              height="211"
              opacity=".65"
              fill={`url(#${uid}light)`}
            />
          </g>
        );
      })}
      <path d="M0 262H800V380H0Z" fill="#152634" />
      <path d="M0 250H800M0 314H800" stroke="#172732" strokeWidth="10" />
      {scene === 1 ? (
        <g fill="#15252e">
          <path d="M0 0H800V34H0ZM139 0H155V380H139ZM657 0H672V380H657Z" />
          <path d="M0 40H800" stroke="#ffa964" strokeWidth="3" />
        </g>
      ) : (
        <path
          d="M0 11Q250 98 800 8"
          stroke="#142733"
          strokeWidth="3"
          fill="none"
        />
      )}
      {[135, 248, 553, 685].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 84 : 112})`}>
          <path d="M0-130V0" stroke="#1a2933" strokeWidth="3" />
          <circle r="55" fill={`url(#${uid}lamp)`} />
          <path d="M-19 3L-9-10H9L19 3Z" fill="#152732" />
          <ellipse cy="6" rx="12" ry="5" fill="#ffe0a7" />
        </g>
      ))}
      {scene === 2 && (
        <path
          d="M0 0H210L96 380H0ZM800 0H600L690 380H800Z"
          fill="#461d2a"
          opacity=".84"
        />
      )}
      <path d="M0 372H800" stroke="#d29d6c" strokeWidth="18" />
    </svg>
  );
}
