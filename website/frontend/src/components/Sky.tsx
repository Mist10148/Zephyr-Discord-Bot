import { weatherIcon } from '../lib/weather'

const DROPS = [250, 300, 350, 400, 450, 500, 550]

/** The drawing on the weather slab. It follows the forecast, and says nothing the
 *  words beside it do not, so it is hidden from screen readers. */
export function Sky({ code, local }: { code: number | null; local: string | null }) {
  const icon = weatherIcon(code, local)
  const light = icon === 'sun' || icon === 'moon' || icon === 'sun-cloud' || (code === 2 && icon === 'cloud')
  const night = icon === 'moon' || (code === 2 && icon === 'cloud')
  const falling = icon === 'rain' || icon === 'storm' || icon === 'snow'
  const clouds = !['sun', 'moon', 'fog'].includes(icon)
  return <svg className={`sky${falling ? ' falling' : ''}`} viewBox="0 0 600 260" preserveAspectRatio="xMaxYMax slice" aria-hidden>
    {light && (night
      ? <path className="sky-sun" d="M478 46a48 48 0 1 0 26 74 40 40 0 0 1-26-74z" />
      : <circle className="sky-sun" cx="455" cy="92" r={clouds ? 46 : 62} />)}
    {clouds && <g className="sky-clouds">
      <path className="sky-near" d={`${falling ? 'M272 260c-18 0-24-14-20-28 4-26 36-38 64-24' : 'M250 260c-6-40 34-66 66-52'} 10-46 78-58 104-18 30-22 78-6 80 32 36-10 78-6 110 16v60H272z`} />
      <path className="sky-far" d="M340 260c4-34 40-46 64-30 18-34 74-32 86 4 34-12 76-12 120 4v40H340z" />
    </g>}
    {falling && <g className={icon === 'snow' ? 'sky-snow' : 'sky-rain'}>{DROPS.map((x, i) => icon === 'snow' ? <circle key={x} cx={x + 20} cy={176 + i % 3 * 26} r="5" /> : <path key={x} d={`M${x + 24} ${160 + i % 3 * 24}l-10 28`} />)}</g>}
    {icon === 'storm' && <path className="sky-sun" d="M438 122l-34 58h26l-14 48 46-64h-27l17-42z" />}
    {icon === 'fog' && <path className="sky-mist" d="M330 96h180M270 130h300M350 164h270M250 198h260M310 232h310" />}
  </svg>
}
