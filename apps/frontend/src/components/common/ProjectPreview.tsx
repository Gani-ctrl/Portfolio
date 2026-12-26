import type { ProjectDto } from "@portfolio/shared-types";

interface ProjectPreviewProps {
  project: ProjectDto;
  className?: string;
}

export function ProjectPreview({
  project,
  className = "h-44 w-full",
}: ProjectPreviewProps) {
  const realImage = project.screenshots?.[0];

  if (realImage) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-deep-navy)] ${className}`}
      >
        <img
          src={realImage}
          alt={project.title}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Domain-matched architectural UI mockups (Champagne Gold, Midnight Navy, Restrained Cyan/Blue — no pink/red gradients)
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#0B1220] ${className}`}
      aria-hidden="true"
    >
      {project.visualTheme === "unverse" && (
        <svg
          viewBox="0 0 360 190"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        >
          <defs>
            <linearGradient id="uv-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#162235" />
              <stop offset="100%" stopColor="#080A10" />
            </linearGradient>
            <radialGradient id="uv-glow" cx="0.5" cy="0.35" r="0.55">
              <stop offset="0%" stopColor="#E9BD72" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#080A10" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="190" fill="url(#uv-bg)" />
          <rect width="360" height="190" fill="url(#uv-glow)" />
          {/* Left device frame */}
          <rect
            x="48"
            y="26"
            width="86"
            height="146"
            rx="12"
            fill="#111A29"
            stroke="rgba(184,194,210,0.22)"
          />
          <rect x="58" y="44" width="66" height="8" rx="4" fill="#1B2638" />
          <rect x="58" y="60" width="52" height="24" rx="6" fill="#162235" />
          <rect x="58" y="92" width="66" height="24" rx="6" fill="#162235" />
          {/* Center focal device frame */}
          <rect
            x="130"
            y="14"
            width="100"
            height="164"
            rx="14"
            fill="#101B2D"
            stroke="rgba(233,189,114,0.52)"
            strokeWidth="1.2"
          />
          <circle cx="180" cy="64" r="20" fill="#E9BD72" fillOpacity="0.16" />
          <path
            d="M180 51C186 58 186 68 180 75C174 68 174 58 180 51Z"
            fill="#E9BD72"
          />
          <path
            d="M167 60C173 61 178 66 180 74C172 72 167 67 167 60Z"
            fill="#F5D18A"
            fillOpacity="0.85"
          />
          <path
            d="M193 60C187 61 182 66 180 74C188 72 193 67 193 60Z"
            fill="#F5D18A"
            fillOpacity="0.85"
          />
          <text
            x="180"
            y="102"
            textAnchor="middle"
            fill="#F5F7FC"
            fontSize="10"
            fontWeight="700"
            letterSpacing="1.6"
          >
            UNVERSE
          </text>
          <rect x="148" y="114" width="64" height="7" rx="3.5" fill="#1B2638" />
          <rect x="156" y="128" width="48" height="16" rx="8" fill="#E9BD72" fillOpacity="0.24" stroke="#E9BD72" strokeOpacity="0.6" />
          {/* Right device frame */}
          <rect
            x="226"
            y="30"
            width="86"
            height="142"
            rx="12"
            fill="#111A29"
            stroke="rgba(184,194,210,0.22)"
          />
          <rect x="238" y="48" width="62" height="36" rx="6" fill="#1B2638" />
          <rect x="238" y="92" width="46" height="8" rx="4" fill="#1B2638" />
          <rect x="238" y="106" width="58" height="8" rx="4" fill="#1B2638" />
        </svg>
      )}

      {project.visualTheme === "edgefnf" && (
        <svg
          viewBox="0 0 360 190"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        >
          <defs>
            <linearGradient id="ef-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0B1626" />
              <stop offset="100%" stopColor="#080A10" />
            </linearGradient>
          </defs>
          <rect width="360" height="190" fill="url(#ef-bg)" />
          <path
            d="M0 140C75 110 135 162 210 128C268 102 315 118 360 96"
            fill="none"
            stroke="#67D9E8"
            strokeOpacity="0.32"
            strokeWidth="1.5"
          />
          <path
            d="M0 156C85 128 150 174 235 142C290 120 330 132 360 116"
            fill="none"
            stroke="#5C9DFF"
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />
          <rect
            x="40"
            y="28"
            width="280"
            height="134"
            rx="12"
            fill="#111A29"
            stroke="rgba(103,217,232,0.34)"
          />
          <path
            d="M92 64L116 54L140 64V85C140 101 129 113 116 119C103 113 92 101 92 85V64Z"
            fill="#162235"
            stroke="#67D9E8"
            strokeWidth="2"
          />
          <path
            d="M107 85L113.5 91.5L125.5 78.5"
            stroke="#72C6A0"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="164" y="72" fill="#F5F7FC" fontSize="12" fontWeight="700">
            EdgeFNF Inference
          </text>
          <text x="164" y="90" fill="#B8C2D2" fontSize="9">
            TinyBERT • Federated Learning • XAI
          </text>
          <rect x="164" y="106" width="128" height="8" rx="4" fill="#1B2638" />
          <rect x="164" y="106" width="98" height="8" rx="4" fill="#67D9E8" />
          <rect x="164" y="124" width="54" height="14" rx="7" fill="#1B2638" stroke="#67D9E8" strokeOpacity="0.4" />
          <rect x="226" y="124" width="66" height="14" rx="7" fill="#1B2638" stroke="#E9BD72" strokeOpacity="0.4" />
        </svg>
      )}

      {project.visualTheme === "smartinsight" && (
        <svg
          viewBox="0 0 360 190"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        >
          <rect width="360" height="190" fill="#0B1220" />
          <rect
            x="34"
            y="24"
            width="292"
            height="142"
            rx="12"
            fill="#111A29"
            stroke="rgba(233,189,114,0.34)"
          />
          <rect x="52" y="40" width="90" height="10" rx="4" fill="#1B2638" />
          <circle cx="288" cy="45" r="5" fill="#E9BD72" />
          <circle cx="304" cy="45" r="5" fill="#5C9DFF" />
          {/* Bar chart */}
          <rect x="56" y="114" width="16" height="32" rx="4" fill="#344D70" />
          <rect x="80" y="96" width="16" height="50" rx="4" fill="#5C9DFF" />
          <rect x="104" y="104" width="16" height="42" rx="4" fill="#344D70" />
          <rect x="128" y="80" width="16" height="66" rx="4" fill="#E9BD72" />
          <rect x="152" y="92" width="16" height="54" rx="4" fill="#F5D18A" />
          <rect x="176" y="70" width="16" height="76" rx="4" fill="#E9BD72" />
          {/* Donut metric widget */}
          <circle
            cx="260"
            cy="106"
            r="28"
            fill="none"
            stroke="#1B2638"
            strokeWidth="10"
          />
          <circle
            cx="260"
            cy="106"
            r="28"
            fill="none"
            stroke="#E9BD72"
            strokeWidth="10"
            strokeDasharray="124 176"
            strokeLinecap="round"
          />
          <rect x="234" y="146" width="52" height="7" rx="3.5" fill="#1B2638" />
        </svg>
      )}

      {project.visualTheme === "taskflow" && (
        <svg
          viewBox="0 0 360 190"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        >
          <rect width="360" height="190" fill="#0B1220" />
          <rect
            x="32"
            y="26"
            width="90"
            height="138"
            rx="10"
            fill="#111A29"
            stroke="rgba(92,157,255,0.28)"
          />
          <rect
            x="135"
            y="26"
            width="90"
            height="138"
            rx="10"
            fill="#111A29"
            stroke="rgba(103,217,232,0.34)"
          />
          <rect
            x="238"
            y="26"
            width="90"
            height="138"
            rx="10"
            fill="#111A29"
            stroke="rgba(114,198,160,0.32)"
          />
          {/* Column headers */}
          <rect x="44" y="38" width="44" height="7" rx="3.5" fill="#5C9DFF" fillOpacity="0.7" />
          <rect x="147" y="38" width="50" height="7" rx="3.5" fill="#E9BD72" fillOpacity="0.8" />
          <rect x="250" y="38" width="40" height="7" rx="3.5" fill="#72C6A0" fillOpacity="0.8" />
          {/* Cards */}
          <rect x="42" y="58" width="70" height="28" rx="6" fill="#1B2638" />
          <rect x="42" y="94" width="70" height="28" rx="6" fill="#1B2638" />
          <rect x="145" y="58" width="70" height="34" rx="6" fill="#162235" stroke="rgba(233,189,114,0.35)" />
          <rect x="145" y="100" width="70" height="26" rx="6" fill="#1B2638" />
          <rect x="248" y="58" width="70" height="28" rx="6" fill="#1B2638" />
          <circle cx="258" cy="72" r="4" fill="#72C6A0" />
        </svg>
      )}

      {(project.visualTheme === "memory-hunt" ||
        project.visualTheme === "job-portal" ||
        project.visualTheme === "custom") && (
        <svg
          viewBox="0 0 360 190"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        >
          <rect width="360" height="190" fill="#0B1220" />
          <rect
            x="44"
            y="26"
            width="272"
            height="138"
            rx="12"
            fill="#111A29"
            stroke="rgba(184,194,210,0.22)"
          />
          {project.visualTheme === "memory-hunt" ? (
            <>
              <rect x="76" y="46" width="44" height="44" rx="8" fill="#1B2638" />
              <rect x="130" y="46" width="44" height="44" rx="8" fill="#E9BD72" fillOpacity="0.22" stroke="#E9BD72" />
              <rect x="184" y="46" width="44" height="44" rx="8" fill="#1B2638" />
              <rect x="238" y="46" width="44" height="44" rx="8" fill="#67D9E8" fillOpacity="0.18" stroke="#67D9E8" />
              <rect x="76" y="100" width="44" height="44" rx="8" fill="#67D9E8" fillOpacity="0.18" stroke="#67D9E8" />
              <rect x="130" y="100" width="44" height="44" rx="8" fill="#1B2638" />
              <rect x="184" y="100" width="44" height="44" rx="8" fill="#E9BD72" fillOpacity="0.22" stroke="#E9BD72" />
              <rect x="238" y="100" width="44" height="44" rx="8" fill="#1B2638" />
            </>
          ) : project.visualTheme === "job-portal" ? (
            <>
              <rect x="64" y="44" width="232" height="24" rx="6" fill="#162235" stroke="rgba(114,198,160,0.35)" />
              <rect x="64" y="80" width="232" height="30" rx="6" fill="#1B2638" />
              <rect x="64" y="118" width="232" height="30" rx="6" fill="#1B2638" />
              <rect x="228" y="88" width="54" height="14" rx="7" fill="#72C6A0" fillOpacity="0.25" />
            </>
          ) : (
            <>
              <rect x="64" y="44" width="120" height="10" rx="5" fill="#E9BD72" fillOpacity="0.65" />
              <rect x="64" y="64" width="232" height="8" rx="4" fill="#1B2638" />
              <rect x="64" y="84" width="106" height="58" rx="8" fill="#162235" stroke="rgba(103,217,232,0.32)" />
              <rect x="182" y="84" width="114" height="58" rx="8" fill="#162235" stroke="rgba(233,189,114,0.32)" />
            </>
          )}
        </svg>
      )}
    </div>
  );
}
