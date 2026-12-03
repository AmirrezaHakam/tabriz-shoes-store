import type { ShoeAngle, ShoeShape } from "@/lib/catalog";

/**
 * Offline studio illustrations. These SVGs stand in for real product photos in
 * Phase 1 and are intentionally kept behind `placeholder://` URLs so swapping in
 * `.webp` assets later needs zero UI changes.
 */

type StudioShoeProps = {
  shape: ShoeShape;
  angle: ShoeAngle;
  tint: string;
  label: string;
  /** When true, omits the baked-in SVG background rect so the parent frame provides the surface. */
  bare?: boolean;
};

type Palette = ReturnType<typeof createPalette>;

const DEFAULT_TINT = "#87986A";

function normalizeHex(input: string): string {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(input.trim()) ? input.trim() : DEFAULT_TINT;
}

function parseHex(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex).slice(1);
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;

  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function toHex(channel: number): string {
  return Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0");
}

/** Mixes `hex` toward `target` by `amount` (0..1). */
function mix(hex: string, target: string, amount: number): string {
  const [r1, g1, b1] = parseHex(hex);
  const [r2, g2, b2] = parseHex(target);
  const t = Math.max(0, Math.min(1, amount));

  return `#${toHex(r1 + (r2 - r1) * t)}${toHex(g1 + (g2 - g1) * t)}${toHex(b1 + (b2 - b1) * t)}`;
}

function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function hashId(value: string): string {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash).toString(36);
}

function createPalette(tint: string) {
  const main = normalizeHex(tint);
  const isLight = luminance(main) > 0.62;
  const ink = "#11160D";

  return {
    main,
    isLight,
    light: mix(main, "#FFFFFF", 0.55),
    highlight: mix(main, "#FFFFFF", 0.78),
    dark: mix(main, ink, 0.32),
    deep: mix(main, ink, 0.52),
    line: mix(main, ink, 0.58),
    sole: mix(main, "#FAFBF8", 0.8),
    soleLine: mix(main, "#7A8172", 0.55),
    lace: isLight ? mix(main, "#1F2617", 0.42) : mix(main, "#FFFFFF", 0.72),
    accent: isLight ? mix(main, "#718355", 0.35) : mix(main, "#CFE1B9", 0.38),
  };
}

export function StudioShoe({ shape, angle, tint, label, bare = false }: StudioShoeProps) {
  const palette = createPalette(tint);
  const uid = `studio-${hashId(`${shape}-${angle}-${tint}-${label}`)}`;
  const shineId = `${uid}-shine`;

  return (
    <svg
      viewBox="0 0 400 300"
      role="img"
      aria-label={label}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      <title>{label}</title>
      <defs>
        {!bare ? (
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FAFBF8" />
            <stop offset="100%" stopColor="#E9F5DB" />
          </linearGradient>
        ) : null}
        <radialGradient id={`${uid}-glow`} cx="50%" cy="38%" r="68%">
          <stop offset="0%" stopColor={palette.main} stopOpacity="0.2" />
          <stop offset="58%" stopColor={palette.main} stopOpacity="0.05" />
          <stop offset="100%" stopColor={palette.main} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={shineId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {!bare ? <rect width="400" height="300" fill={`url(#${uid}-bg)`} /> : null}
      <ellipse cx="200" cy="122" rx="180" ry="116" fill={`url(#${uid}-glow)`} />
      <ellipse
        cx="200"
        cy="152"
        rx="118"
        ry="85"
        fill="none"
        stroke="#1F2617"
        strokeOpacity="0.05"
      />
      <ellipse cx="200" cy="247" rx="122" ry="9" fill="#1F2617" opacity="0.08" />

      {angle === "side" ? (
        <SideView shape={shape} palette={palette} shineId={shineId} />
      ) : (
        <TopView shape={shape} palette={palette} shineId={shineId} />
      )}
    </svg>
  );
}

type ViewProps = {
  palette: Palette;
  shineId: string;
};

function SideView({ shape, palette, shineId }: ViewProps & { shape: ShoeShape }) {
  switch (shape) {
    case "sneaker":
      return <SneakerSide palette={palette} shineId={shineId} />;
    case "sport":
      return <SportSide palette={palette} shineId={shineId} />;
    case "oxford":
      return <OxfordSide palette={palette} shineId={shineId} />;
    case "boot":
      return <BootSide palette={palette} shineId={shineId} />;
    case "sandal":
      return <SandalSide palette={palette} shineId={shineId} />;
  }
}

function SneakerSide({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      {/* outsole */}
      <path
        d="M54 215C54 204 64 197 83 195L317 178C344 176 357 187 358 201C359 216 346 224 324 226L91 236C70 237 55 229 54 215Z"
        fill={p.sole}
      />
      <path
        d="M65 226C95 234 130 236 168 232L323 222C340 221 350 216 356 208"
        stroke={p.soleLine}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
      <path d="M82 204L320 199" stroke={p.deep} strokeOpacity="0.14" strokeWidth="3" />

      {/* upper */}
      <path
        d="M78 201C79 176 93 157 119 147L197 122C221 115 242 121 257 137L323 196C327 201 327 204 323 205L78 205Z"
        fill={p.main}
      />
      <path
        d="M78 201C79 176 93 157 119 147L197 122C221 115 242 121 257 137L323 196C327 201 327 204 323 205L78 205Z"
        fill={`url(#${shineId})`}
      />

      {/* tongue + laces */}
      <path
        d="M151 147C176 136 207 130 236 135L233 148C207 143 180 149 161 159Z"
        fill={p.light}
        opacity="0.45"
      />
      <g stroke={p.lace} strokeWidth="5" strokeLinecap="round">
        <path d="M160 151L187 162" />
        <path d="M174 144L201 155" />
        <path d="M188 138L216 149" />
        <path d="M202 132L231 143" />
      </g>

      {/* toe cap */}
      <path
        d="M78 201C79 177 92 159 116 149C138 140 157 145 167 157C157 176 135 190 108 197C94 200 84 202 78 201Z"
        fill={p.light}
        opacity="0.32"
      />
      <path
        d="M119 147C126 162 132 178 131 198"
        stroke={p.dark}
        strokeWidth="1.5"
        strokeDasharray="4 4"
        opacity="0.22"
        fill="none"
      />

      {/* side accent */}
      <path
        d="M124 194C180 174 243 165 309 179"
        stroke={p.accent}
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
      <path
        d="M128 200C184 182 245 172 312 186"
        stroke={p.deep}
        strokeOpacity="0.16"
        strokeWidth="2"
        fill="none"
      />

      {/* collar */}
      <path
        d="M260 137C280 144 299 160 313 181"
        stroke={p.dark}
        strokeWidth="13"
        strokeLinecap="round"
        opacity="0.45"
        fill="none"
      />
      <path
        d="M265 134C283 141 300 157 312 177C303 184 292 186 282 183C285 165 277 148 265 134Z"
        fill={p.deep}
        opacity="0.2"
      />
      <path
        d="M300 179C307 184 313 191 317 198"
        stroke={p.dark}
        strokeOpacity="0.22"
        strokeWidth="2"
        fill="none"
      />
    </g>
  );
}

function SportSide({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      {/* chunky sole */}
      <path
        d="M50 211C50 198 62 190 83 188L321 171C348 169 362 180 363 195C364 211 350 221 326 224L88 237C65 238 51 228 50 211Z"
        fill={p.sole}
      />
      <path
        d="M60 228C92 237 126 239 162 235L326 224C345 222 356 216 363 206"
        stroke={p.soleLine}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity="0.75"
      />
      <circle cx="315" cy="211" r="12" fill={p.light} opacity="0.6" />
      <circle cx="315" cy="211" r="5.5" fill={p.deep} opacity="0.22" />

      {/* upper */}
      <path
        d="M72 203C72 179 86 159 112 149L192 123C218 114 243 120 259 140L324 196C328 201 328 205 324 206L72 206Z"
        fill={p.main}
      />
      <path
        d="M72 203C72 179 86 159 112 149L192 123C218 114 243 120 259 140L324 196C328 201 328 205 324 206L72 206Z"
        fill={`url(#${shineId})`}
      />

      {/* toe bumper */}
      <path
        d="M72 203C73 180 84 163 104 153C120 145 132 150 138 163C132 183 114 196 90 201Z"
        fill={p.light}
        opacity="0.42"
      />

      {/* tongue + laces */}
      <path
        d="M148 146C174 134 206 128 236 134L233 148C206 142 178 149 158 160Z"
        fill={p.light}
        opacity="0.4"
      />
      <g stroke={p.lace} strokeWidth="5" strokeLinecap="round">
        <path d="M157 151L185 162" />
        <path d="M171 144L199 155" />
        <path d="M185 137L214 148" />
        <path d="M199 131L229 142" />
      </g>

      {/* mesh dots */}
      <g fill={p.light} opacity="0.5">
        <circle cx="128" cy="170" r="2.2" />
        <circle cx="140" cy="167" r="2.2" />
        <circle cx="152" cy="164" r="2.2" />
        <circle cx="133" cy="181" r="2.2" />
        <circle cx="145" cy="178" r="2.2" />
        <circle cx="157" cy="175" r="2.2" />
        <circle cx="138" cy="192" r="2.2" />
        <circle cx="150" cy="189" r="2.2" />
      </g>

      {/* dynamic panels */}
      <path
        d="M152 198L212 137"
        stroke={p.light}
        strokeWidth="13"
        strokeLinecap="round"
        opacity="0.32"
        fill="none"
      />
      <path
        d="M172 203L232 141"
        stroke={p.accent}
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.65"
        fill="none"
      />
      <path
        d="M188 206L246 147"
        stroke={p.deep}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.18"
        fill="none"
      />

      {/* collar */}
      <path
        d="M262 140C282 149 300 166 314 186"
        stroke={p.dark}
        strokeWidth="11"
        strokeLinecap="round"
        opacity="0.4"
        fill="none"
      />
    </g>
  );
}

function OxfordSide({ palette: p, shineId }: ViewProps) {
  const brogues: Array<[number, number]> = [
    [98, 190],
    [107, 181],
    [118, 175],
    [130, 170],
    [143, 166],
    [156, 163],
    [169, 160],
  ];

  return (
    <g>
      {/* slim sole */}
      <path
        d="M56 219C56 210 65 205 81 203L316 185C342 183 356 191 358 202C360 214 348 221 328 223L90 234C70 235 57 229 56 219Z"
        fill={p.sole}
      />
      <path
        d="M68 223C124 230 240 222 348 209"
        stroke={p.soleLine}
        strokeWidth="2.5"
        strokeDasharray="5 4"
        strokeLinecap="round"
        fill="none"
        opacity="0.65"
      />

      {/* upper */}
      <path
        d="M70 211C70 192 82 177 103 169C139 157 177 148 204 136C224 127 243 129 256 141C274 158 294 181 313 200C317 204 317 209 312 210L70 210Z"
        fill={p.main}
      />
      <path
        d="M70 211C70 192 82 177 103 169C139 157 177 148 204 136C224 127 243 129 256 141C274 158 294 181 313 200C317 204 317 209 312 210L70 210Z"
        fill={`url(#${shineId})`}
      />

      {/* wingtip + broguing */}
      <path
        d="M86 200C102 185 122 175 145 168"
        stroke={p.dark}
        strokeWidth="1.6"
        strokeDasharray="4 4"
        opacity="0.22"
        fill="none"
      />
      <path
        d="M104 168C112 180 120 194 124 207"
        stroke={p.dark}
        strokeWidth="1.6"
        opacity="0.22"
        fill="none"
      />
      <g fill={p.dark} opacity="0.3">
        {brogues.map(([cx, cy], index) => (
          <circle key={index} cx={cx} cy={cy} r="2" />
        ))}
      </g>

      {/* laces */}
      <g stroke={p.lace} strokeWidth="4.5" strokeLinecap="round">
        <path d="M199 139L219 150" />
        <path d="M211 133L231 144" />
        <path d="M223 128L242 139" />
      </g>
      <path
        d="M196 136C212 130 228 129 241 134"
        stroke={p.light}
        strokeWidth="3"
        opacity="0.4"
        fill="none"
      />

      {/* heel counter */}
      <path
        d="M262 146C282 162 300 182 312 200L294 204C286 186 274 169 258 156Z"
        fill={p.dark}
        opacity="0.24"
      />
      <path
        d="M266 150C284 166 300 185 310 201"
        stroke={p.light}
        strokeWidth="1.5"
        opacity="0.25"
        fill="none"
      />
      <path
        d="M282 138C294 143 305 152 314 164"
        stroke={p.dark}
        strokeWidth="2"
        opacity="0.16"
        fill="none"
      />
    </g>
  );
}

function BootSide({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      {/* outsole + block heel */}
      <path
        d="M50 212C50 200 61 192 81 190L318 173C346 171 360 181 361 196C362 211 349 221 327 223L88 236C64 237 51 227 50 212Z"
        fill={p.sole}
      />
      <path
        d="M298 220L361 212L361 227C361 235 353 239 340 240L306 242C298 242 294 237 294 231Z"
        fill={p.deep}
        opacity="0.32"
      />
      <path
        d="M62 225C96 234 132 236 170 232L326 222C344 221 355 215 361 206"
        stroke={p.soleLine}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />

      {/* tall upper */}
      <path
        d="M72 203C73 181 86 164 111 154C145 141 183 134 211 127L238 123L241 90C241 80 249 74 260 74L292 74C302 74 309 80 309 90L309 164C318 178 325 192 327 203L72 203Z"
        fill={p.main}
      />
      <path
        d="M72 203C73 181 86 164 111 154C145 141 183 134 211 127L238 123L241 90C241 80 249 74 260 74L292 74C302 74 309 80 309 90L309 164C318 178 325 192 327 203L72 203Z"
        fill={`url(#${shineId})`}
      />

      {/* cuff + pull tab */}
      <path
        d="M243 94C244 84 252 79 262 79L291 79C300 79 306 83 307 89"
        stroke={p.dark}
        strokeWidth="10"
        strokeLinecap="round"
        opacity="0.32"
        fill="none"
      />
      <path
        d="M241 101C260 105 292 105 309 101"
        stroke={p.light}
        strokeWidth="2"
        opacity="0.3"
        fill="none"
      />
      <rect x="299" y="54" width="12" height="23" rx="6" fill={p.dark} opacity="0.42" />
      <path d="M305 61L305 71" stroke={p.light} strokeWidth="1.5" opacity="0.6" />

      {/* zipper */}
      <path
        d="M305 110L305 158"
        stroke={p.dark}
        strokeWidth="2"
        strokeDasharray="5 5"
        opacity="0.4"
      />

      {/* toe cap + creases */}
      <path
        d="M72 203C73 182 85 166 107 157C129 148 147 153 156 165C147 184 128 195 103 200C89 202 79 204 72 203Z"
        fill={p.light}
        opacity="0.28"
      />
      <path
        d="M111 155C118 169 123 185 122 201"
        stroke={p.dark}
        strokeWidth="1.5"
        strokeDasharray="4 4"
        opacity="0.2"
        fill="none"
      />
      <path
        d="M236 176C244 180 251 183 258 184"
        stroke={p.dark}
        strokeWidth="1.5"
        opacity="0.16"
        fill="none"
      />
      <path
        d="M242 164C250 168 257 170 264 171"
        stroke={p.dark}
        strokeWidth="1.5"
        opacity="0.12"
        fill="none"
      />

      {/* laces + tongue */}
      <path
        d="M148 152C174 140 204 134 230 140L227 153C202 147 176 154 157 164Z"
        fill={p.light}
        opacity="0.38"
      />
      <g stroke={p.lace} strokeWidth="5" strokeLinecap="round">
        <path d="M156 156L184 167" />
        <path d="M171 149L199 160" />
        <path d="M186 142L215 153" />
        <path d="M201 136L230 147" />
      </g>

      {/* side seam */}
      <path
        d="M236 128C248 145 260 165 270 187"
        stroke={p.dark}
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity="0.2"
        fill="none"
      />
    </g>
  );
}

function SandalSide({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      {/* footbed + heel block */}
      <path
        d="M55 207C55 196 67 189 87 187L316 171C343 169 357 179 357 194C357 209 343 217 320 219L89 231C67 232 55 222 55 207Z"
        fill={p.sole}
      />
      <path
        d="M291 219L354 211L354 229C354 236 347 239 336 240L300 242C292 242 288 237 288 231Z"
        fill={p.deep}
        opacity="0.28"
      />
      <path
        d="M70 211C130 218 250 211 350 197"
        stroke={p.soleLine}
        strokeWidth="2.5"
        opacity="0.55"
        fill="none"
      />
      <path
        d="M55 207C55 196 67 189 87 187L316 171C343 169 357 179 357 194C357 209 343 217 320 219L89 231C67 232 55 222 55 207Z"
        fill={`url(#${shineId})`}
        opacity="0.5"
      />

      {/* toe strap */}
      <path
        d="M95 196C100 174 127 168 148 187"
        stroke={p.main}
        strokeWidth="13"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M98 193C104 177 126 172 144 188"
        stroke={p.light}
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.4"
        fill="none"
      />

      {/* mid strap */}
      <path
        d="M160 189C168 162 202 157 219 181"
        stroke={p.main}
        strokeWidth="13"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M163 186C171 166 197 162 214 180"
        stroke={p.light}
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.38"
        fill="none"
      />

      {/* ankle strap + buckle */}
      <path
        d="M252 180C262 154 297 152 312 176"
        stroke={p.main}
        strokeWidth="13"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M255 178C265 158 292 156 307 174"
        stroke={p.light}
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.38"
        fill="none"
      />
      <rect
        x="284"
        y="149"
        width="13"
        height="18"
        rx="3"
        fill={p.sole}
        stroke={p.dark}
        strokeWidth="1.5"
      />
      <path d="M290 154L290 162" stroke={p.dark} strokeWidth="1.2" opacity="0.5" />

      {/* heel strap connector */}
      <path
        d="M307 176C316 184 323 194 328 203"
        stroke={p.main}
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

const FOOT_PATH =
  "M199 42C224 41 244 57 250 84C255 106 248 126 244 146C240 166 238 184 236 202C233 228 224 252 201 254C180 256 166 238 165 216C164 198 158 178 150 158C140 132 139 100 152 76C162 56 178 43 199 42Z";

const INNER_TRANSFORM = "translate(200 150) scale(0.935) translate(-200 -150)";

function TopView({ shape, palette, shineId }: ViewProps & { shape: ShoeShape }) {
  switch (shape) {
    case "sneaker":
      return <SneakerTop palette={palette} shineId={shineId} />;
    case "sport":
      return <SportTop palette={palette} shineId={shineId} />;
    case "oxford":
      return <OxfordTop palette={palette} shineId={shineId} />;
    case "boot":
      return <BootTop palette={palette} shineId={shineId} />;
    case "sandal":
      return <SandalTop palette={palette} shineId={shineId} />;
  }
}

function TopBase({ palette: p, fill = p.main }: { palette: Palette; fill?: string }) {
  return (
    <g>
      <path d={FOOT_PATH} fill={p.sole} />
      <path d={FOOT_PATH} fill="none" stroke={p.soleLine} strokeWidth="1.5" opacity="0.4" />
      <path d={FOOT_PATH} fill={fill} transform={INNER_TRANSFORM} />
    </g>
  );
}

function SneakerTop({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      <TopBase palette={p} />
      <path
        d={FOOT_PATH}
        fill={`url(#${shineId})`}
        opacity="0.4"
        transform={INNER_TRANSFORM}
      />

      {/* toe cap */}
      <path
        d="M156 82C178 70 222 70 244 84"
        stroke={p.dark}
        strokeWidth="1.6"
        opacity="0.28"
        fill="none"
      />
      <path
        d="M160 90C182 80 218 80 240 92"
        stroke={p.light}
        strokeWidth="3"
        opacity="0.28"
        fill="none"
      />

      {/* tongue + laces */}
      <path
        d="M169 116C186 108 214 108 231 116L228 188C212 181 188 181 172 188Z"
        fill={p.light}
        opacity="0.4"
      />
      <g stroke={p.lace} strokeWidth="6" strokeLinecap="round">
        <path d="M170 128L230 128" />
        <path d="M168 144L232 144" />
        <path d="M169 160L231 160" />
        <path d="M173 176L227 176" />
      </g>

      {/* side accents */}
      <path
        d="M153 190C148 170 147 148 151 126"
        stroke={p.accent}
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.5"
        fill="none"
      />
      <path
        d="M247 190C252 170 253 148 249 126"
        stroke={p.accent}
        strokeWidth="7"
        strokeLinecap="round"
        opacity="0.5"
        fill="none"
      />

      {/* heel opening */}
      <ellipse cx="199" cy="218" rx="26" ry="24" fill={p.deep} opacity="0.42" />
      <ellipse cx="199" cy="216" rx="19" ry="17" fill={p.dark} opacity="0.55" />
      <ellipse
        cx="199"
        cy="218"
        rx="30"
        ry="28"
        fill="none"
        stroke={p.light}
        strokeWidth="2.5"
        opacity="0.45"
      />
    </g>
  );
}

function SportTop({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      <TopBase palette={p} />
      <path
        d={FOOT_PATH}
        fill={`url(#${shineId})`}
        opacity="0.35"
        transform={INNER_TRANSFORM}
      />

      {/* mesh side panels */}
      <path
        d="M153 120C146 145 146 172 152 198L170 194C164 168 164 142 169 118Z"
        fill={p.light}
        opacity="0.24"
      />
      <path
        d="M247 120C254 145 254 172 248 198L230 194C236 168 236 142 231 118Z"
        fill={p.light}
        opacity="0.24"
      />
      <g fill={p.light} opacity="0.45">
        <circle cx="158" cy="136" r="2" />
        <circle cx="160" cy="151" r="2" />
        <circle cx="158" cy="166" r="2" />
        <circle cx="162" cy="181" r="2" />
        <circle cx="242" cy="136" r="2" />
        <circle cx="240" cy="151" r="2" />
        <circle cx="242" cy="166" r="2" />
        <circle cx="238" cy="181" r="2" />
      </g>

      {/* toe bumper */}
      <path
        d="M158 82C178 68 222 68 242 82"
        stroke={p.dark}
        strokeWidth="2"
        opacity="0.26"
        fill="none"
      />

      {/* laces */}
      <path
        d="M168 114C186 106 214 106 232 114L229 186C213 179 187 179 171 186Z"
        fill={p.light}
        opacity="0.36"
      />
      <g stroke={p.lace} strokeWidth="6" strokeLinecap="round">
        <path d="M170 126L230 126" />
        <path d="M168 142L232 142" />
        <path d="M169 158L231 158" />
        <path d="M173 174L227 174" />
      </g>

      {/* heel opening + pull tab */}
      <ellipse cx="199" cy="217" rx="26" ry="23" fill={p.deep} opacity="0.4" />
      <ellipse cx="199" cy="215" rx="19" ry="16" fill={p.dark} opacity="0.52" />
      <rect x="191" y="243" width="18" height="8" rx="4" fill={p.dark} opacity="0.35" />
    </g>
  );
}

function OxfordTop({ palette: p, shineId }: ViewProps) {
  const brogues: Array<[number, number]> = [
    [166, 94],
    [178, 87],
    [191, 84],
    [209, 84],
    [222, 87],
    [234, 94],
  ];

  return (
    <g>
      <TopBase palette={p} />
      <path
        d={FOOT_PATH}
        fill={`url(#${shineId})`}
        opacity="0.45"
        transform={INNER_TRANSFORM}
      />

      {/* pointed toe cap */}
      <path
        d="M151 100C171 64 229 64 249 100C236 116 164 116 151 100Z"
        fill={p.light}
        opacity="0.28"
      />
      <path
        d="M151 100C171 116 229 116 249 100"
        stroke={p.dark}
        strokeWidth="1.5"
        opacity="0.22"
        fill="none"
      />
      <g fill={p.dark} opacity="0.28">
        {brogues.map(([cx, cy], index) => (
          <circle key={index} cx={cx} cy={cy} r="1.9" />
        ))}
      </g>

      {/* centre seam + vamp */}
      <path
        d="M200 104L200 200"
        stroke={p.dark}
        strokeWidth="1.4"
        strokeDasharray="4 5"
        opacity="0.16"
      />
      <path
        d="M164 120C180 114 220 114 236 120"
        stroke={p.dark}
        strokeWidth="1.4"
        opacity="0.15"
        fill="none"
      />

      {/* laces */}
      <g stroke={p.lace} strokeWidth="4.5" strokeLinecap="round">
        <path d="M182 142L218 142" />
        <path d="M181 157L219 157" />
        <path d="M182 172L218 172" />
      </g>

      {/* heel counter + opening */}
      <path
        d="M172 224C182 236 218 236 228 224"
        stroke={p.dark}
        strokeWidth="1.5"
        opacity="0.2"
        fill="none"
      />
      <ellipse cx="199" cy="217" rx="23" ry="22" fill={p.deep} opacity="0.44" />
      <ellipse cx="199" cy="215" rx="16" ry="15" fill={p.dark} opacity="0.55" />
      <ellipse
        cx="199"
        cy="217"
        rx="27"
        ry="26"
        fill="none"
        stroke={p.light}
        strokeWidth="2"
        opacity="0.35"
      />
    </g>
  );
}

function BootTop({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      <TopBase palette={p} />

      {/* shaft overlay */}
      <path
        d="M164 120C164 110 172 103 183 103L217 103C228 103 236 110 236 120L241 204C243 230 230 248 200 248C170 248 159 230 161 204Z"
        fill={p.main}
      />
      <path
        d="M164 120C164 110 172 103 183 103L217 103C228 103 236 110 236 120L241 204C243 230 230 248 200 248C170 248 159 230 161 204Z"
        fill={`url(#${shineId})`}
      />

      {/* shaft cuff */}
      <path
        d="M162 190C174 198 226 198 240 190"
        stroke={p.light}
        strokeWidth="2"
        opacity="0.24"
        fill="none"
      />

      {/* zipper + pull */}
      <path
        d="M237 130L237 192"
        stroke={p.dark}
        strokeWidth="2"
        strokeDasharray="5 5"
        opacity="0.45"
      />
      <circle cx="237" cy="194" r="3" fill={p.dark} opacity="0.45" />

      {/* laces */}
      <g stroke={p.lace} strokeWidth="5" strokeLinecap="round">
        <path d="M176 116L224 116" />
        <path d="M175 131L225 131" />
        <path d="M176 146L224 146" />
        <path d="M179 161L221 161" />
      </g>

      {/* toe seam */}
      <path
        d="M160 80C180 66 220 66 240 80"
        stroke={p.dark}
        strokeWidth="1.6"
        opacity="0.24"
        fill="none"
      />

      {/* opening */}
      <ellipse cx="200" cy="216" rx="35" ry="29" fill={p.deep} opacity="0.44" />
      <ellipse cx="200" cy="214" rx="25" ry="21" fill={p.dark} opacity="0.55" />
      <ellipse
        cx="200"
        cy="216"
        rx="39"
        ry="33"
        fill="none"
        stroke={p.light}
        strokeWidth="2.5"
        opacity="0.35"
      />

      {/* heel pull tab */}
      <rect x="242" y="232" width="10" height="13" rx="4" fill={p.dark} opacity="0.35" />
    </g>
  );
}

function SandalTop({ palette: p, shineId }: ViewProps) {
  return (
    <g>
      <TopBase palette={p} fill={p.light} />
      <path
        d={FOOT_PATH}
        fill={`url(#${shineId})`}
        opacity="0.55"
        transform={INNER_TRANSFORM}
      />

      {/* toe post */}
      <path
        d="M200 68L188 88M200 68L212 88"
        stroke={p.main}
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />

      {/* toe strap */}
      <path
        d="M156 98C176 86 224 86 244 98L241 114C220 104 180 104 159 114Z"
        fill={p.main}
      />
      <path
        d="M157 100C178 90 222 90 243 100"
        stroke={p.light}
        strokeWidth="2.5"
        opacity="0.4"
        fill="none"
      />

      {/* mid strap */}
      <path
        d="M154 146C176 134 224 134 246 146L243 161C222 150 178 150 157 161Z"
        fill={p.main}
      />
      <path
        d="M155 148C178 138 222 138 245 148"
        stroke={p.light}
        strokeWidth="2.5"
        opacity="0.4"
        fill="none"
      />

      {/* ankle strap + buckle */}
      <path
        d="M160 200C180 190 220 190 240 200L240 214C220 204 180 204 160 214Z"
        fill={p.main}
      />
      <path
        d="M161 202C182 192 218 192 239 202"
        stroke={p.light}
        strokeWidth="2.5"
        opacity="0.4"
        fill="none"
      />
      <rect
        x="233"
        y="193"
        width="13"
        height="22"
        rx="3"
        fill={p.sole}
        stroke={p.dark}
        strokeWidth="1.5"
      />
      <path d="M239 199L239 209" stroke={p.dark} strokeWidth="1.2" opacity="0.5" />

      {/* heel cup */}
      <path
        d="M176 232C188 244 212 244 224 232"
        stroke={p.dark}
        strokeWidth="1.5"
        opacity="0.18"
        fill="none"
      />
    </g>
  );
}
