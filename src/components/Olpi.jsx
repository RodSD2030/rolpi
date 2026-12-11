import React from 'react';

const TEAL = 'var(--olpros-teal, #04fdc2)';
const TEAL_LIGHT = 'var(--olpros-teal-light, #29f2e2)';
const TEAL_PALE = 'var(--olpros-teal-pale, #c7fdec)';
const NAVY = 'var(--olpros-navy, #112e5c)';
const YELLOW = 'var(--olpros-yellow, #ffde58)';
const SHADE = '#0aa094';

// Flap lift per expression — the main personality lever.
const FLAPS = {
  neutral: [202, -22],
  explaining: [212, -32],
  pleased: [232, -52],
  thinking: [194, -58],
  alert: [252, -72],
  waving: [236, -56],
  worried: [168, 12],
  sad: [152, 28],
};

function Flaps({ expression }) {
  const [l, r] = FLAPS[expression] || FLAPS.neutral;
  return (
    <g>
      <rect x="0" y="-11" width="46" height="22" rx="9" fill={TEAL_LIGHT} transform={`translate(52,44) rotate(${l})`} />
      <rect x="0" y="-11" width="46" height="22" rx="9" fill={TEAL_LIGHT} transform={`translate(168,44) rotate(${r})`} />
    </g>
  );
}

function Eyelids({ talking }) {
  if (!talking) return null;
  return (
    <g fill={TEAL}>
      <rect x="71" y="103" width="30" height="20" rx="10" style={{ animation: 'olpi-eyelid-l 4s ease-in-out infinite', transformOrigin: '86px 103px' }} />
      <rect x="121" y="103" width="30" height="20" rx="10" style={{ animation: 'olpi-eyelid-r 4s ease-in-out infinite', transformOrigin: '136px 103px' }} />
    </g>
  );
}

function Eyes({ expression }) {
  if (expression === 'waving') {
    return (
      <g>
        <circle cx="85" cy="118" r="12.5" fill={NAVY} />
        <circle cx="135" cy="118" r="12.5" fill={NAVY} />
        <circle cx="89" cy="113" r="4" fill="#fff" />
        <circle cx="139" cy="113" r="4" fill="#fff" />
      </g>
    );
  }
  if (expression === 'pleased') {
    return (
      <g fill="none" stroke={NAVY} strokeWidth="8" strokeLinecap="round">
        <path d="M73,124 Q85,109 97,124" />
        <path d="M123,124 Q135,109 147,124" />
      </g>
    );
  }
  if (expression === 'alert') {
    return (
      <g>
        <circle cx="85" cy="117" r="15" fill={NAVY} />
        <circle cx="135" cy="117" r="15" fill={NAVY} />
        <circle cx="90" cy="111" r="4.5" fill="#fff" />
        <circle cx="140" cy="111" r="4.5" fill="#fff" />
      </g>
    );
  }
  if (expression === 'worried' || expression === 'sad') {
    const sad = expression === 'sad';
    const r = sad ? 14 : 12.5;
    return (
      <g>
        <circle cx="85" cy="121" r={r} fill={NAVY} />
        <circle cx="135" cy="121" r={r} fill={NAVY} />
        <circle cx={sad ? 89 : 88} cy="115" r="4.5" fill="#fff" />
        <circle cx={sad ? 139 : 138} cy="115" r="4.5" fill="#fff" />
        <g fill="none" stroke={NAVY} strokeWidth="6" strokeLinecap="round">
          <path d={sad ? 'M68,106 L99,89' : 'M70,103 L98,93'} />
          <path d={sad ? 'M121,89 L152,106' : 'M122,93 L150,103'} />
        </g>
        {sad && <path d="M150,134 Q156,146 150,152 Q144,146 150,134 Z" fill="#7fd0ff" />}
      </g>
    );
  }
  if (expression === 'thinking') {
    return (
      <g>
        <circle cx="86" cy="112" r="11" fill={NAVY} />
        <circle cx="136" cy="112" r="11" fill={NAVY} />
      </g>
    );
  }
  return (
    <g>
      <circle cx="85" cy="118" r="12" fill={NAVY} />
      <circle cx="135" cy="118" r="12" fill={NAVY} />
    </g>
  );
}

function Mouth({ expression }) {
  switch (expression) {
    case 'pleased':
    case 'waving':
      return (
        <g>
          <path d="M88,148 Q110,176 132,148 Z" fill={NAVY} />
          <path d="M99,163 Q110,172 121,163 Z" fill={TEAL_PALE} />
        </g>
      );
    case 'explaining':
      return <ellipse cx="110" cy="155" rx="11" ry="14" fill={NAVY} />;
    case 'thinking':
      return <path d="M99,158 L124,152" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />;
    case 'alert':
      return <circle cx="110" cy="157" r="11" fill={NAVY} />;
    case 'worried':
      return <path d="M95,163 Q110,151 125,163" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />;
    case 'sad':
      return <path d="M91,168 Q110,148 129,168" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />;
    default:
      return <path d="M94,150 Q110,163 126,150" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />;
  }
}

function Legs() {
  return (
    <g>
      <path d="M84,196 L79,222" fill="none" stroke={TEAL} strokeWidth="15" strokeLinecap="round" />
      <path d="M136,196 L141,222" fill="none" stroke={TEAL} strokeWidth="15" strokeLinecap="round" />
      <ellipse cx="74" cy="228" rx="15" ry="8" fill={SHADE} />
      <ellipse cx="146" cy="228" rx="15" ry="8" fill={SHADE} />
    </g>
  );
}

const ARM_PATHS = {
  pointing: { left: 'M32,138 Q-6,156 2,188', right: 'M188,134 Q226,124 250,102' },
  waving: { left: 'M32,138 Q-6,156 2,188', right: 'M188,130 Q220,100 216,62' },
  'holding-chart': { left: 'M34,146 Q10,184 46,196', right: 'M186,146 Q210,184 174,196' },
  standing: { left: 'M32,138 Q-8,158 0,190', right: 'M188,138 Q228,158 220,190' },
};

function Arms({ pose, only }) {
  const s = { fill: 'none', stroke: TEAL, strokeWidth: 15, strokeLinecap: 'round' };
  const { left, right } = ARM_PATHS[pose] || ARM_PATHS.standing;
  return (
    <g>
      {only !== 'right' && <path d={left} {...s} />}
      {only !== 'left' && <path d={right} {...s} />}
    </g>
  );
}

const TALK_KEYFRAMES = `
@keyframes olpi-talk-bob{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(-5px) rotate(-1.2deg)}}
@keyframes olpi-talk-flap{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-6deg)}}
@keyframes olpi-talk-mouth{0%,100%{transform:scaleY(1)}30%{transform:scaleY(0.55)}60%{transform:scaleY(1.15)}80%{transform:scaleY(0.7)}}
@keyframes olpi-eyelid-l{0%,36%,44%,100%{transform:scaleY(0)}40%{transform:scaleY(1)}}
@keyframes olpi-eyelid-r{0%,36%,44%,70%,80%,100%{transform:scaleY(0)}40%,75%{transform:scaleY(1)}}
@keyframes olpi-talk-gesture-l{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-7deg)}}
@keyframes olpi-talk-gesture-r{0%,100%{transform:rotate(0deg)}50%{transform:rotate(9deg)}}
`;
let talkStyleInjected = false;

export function Olpi({
  expression = 'neutral',
  pose = 'standing',
  size = 200,
  accent = false,
  talking = false,
  title,
  style,
  ...rest
}) {
  const h = size;
  const w = size * (300 / 260);
  const peeking = pose === 'peeking';
  const holding = pose === 'holding-chart';
  const rid = React.useId ? React.useId().replace(/:/g, '') : 'olpi';

  React.useEffect(() => {
    if (talking && !talkStyleInjected && typeof document !== 'undefined') {
      const el = document.createElement('style');
      el.textContent = TALK_KEYFRAMES;
      document.head.appendChild(el);
      talkStyleInjected = true;
    }
  }, [talking]);

  return (
    <svg
      viewBox="-40 0 300 260"
      width={w}
      height={h}
      role="img"
      aria-label={title || `Rolpi, ${expression}`}
      style={{ display: 'block', overflow: 'visible', ...(talking ? { animation: 'olpi-talk-bob 1.1s ease-in-out infinite', transformOrigin: '110px 260px' } : {}), ...style }}
      {...rest}
    >
      {peeking && (
        <defs>
          <clipPath id={rid}><rect x="-40" y="0" width="300" height="178" /></clipPath>
        </defs>
      )}
      <g clipPath={peeking ? `url(#${rid})` : undefined}>
        {!peeking && <Legs />}
        <g style={talking ? { animation: 'olpi-talk-gesture-l 0.9s ease-in-out infinite', transformOrigin: '35px 140px' } : undefined}>
          <Arms pose={pose} only="left" />
        </g>
        <g style={talking ? { animation: 'olpi-talk-gesture-r 1.05s ease-in-out infinite', transformOrigin: '188px 138px' } : undefined}>
          <Arms pose={pose} only="right" />
        </g>
        <g style={talking ? { animation: 'olpi-talk-flap 1.1s ease-in-out infinite', transformOrigin: '110px 44px' } : undefined}>
          <Flaps expression={expression} />
        </g>
        {/* lid */}
        <path d="M52,44 L168,44 L190,74 L30,74 Z" fill={TEAL_LIGHT} />
        {/* front panel */}
        <rect x="30" y="72" width="160" height="126" rx="13" fill={TEAL} />
        {/* tape seam */}
        <rect x="30" y="72" width="160" height="9" fill={TEAL_PALE} />
        {!holding && (
          <g fill={SHADE}>
            <rect x="46" y="170" width="5" height="20" rx="1" />
            <rect x="56" y="170" width="9" height="20" rx="1" />
            <rect x="70" y="170" width="5" height="20" rx="1" />
            <rect x="80" y="170" width="9" height="20" rx="1" />
          </g>
        )}
        {accent && !holding && <circle cx="164" cy="180" r="13" fill={YELLOW} />}
        <Eyes expression={expression} />
        <Eyelids talking={talking} />
        <g style={talking ? { animation: 'olpi-talk-mouth 0.45s ease-in-out infinite', transformOrigin: '110px 155px' } : undefined}>
          <Mouth expression={expression} />
        </g>
      </g>
      {holding && (
        <g>
          <rect x="62" y="174" width="96" height="62" rx="7" fill="#fff" stroke={NAVY} strokeWidth="5" />
          <rect x="74" y="208" width="14" height="18" fill={NAVY} />
          <rect x="96" y="196" width="14" height="30" fill={NAVY} />
          <rect x="118" y="184" width="14" height="42" fill={accent ? YELLOW : TEAL} />
        </g>
      )}
      {pose === 'pointing' && accent && <circle cx="252" cy="100" r="9" fill={YELLOW} />}
    </svg>
  );
}
