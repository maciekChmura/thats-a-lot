import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

export const GripIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
    {[4, 9, 14].map((y) => (
      <g key={y}>
        <circle cx="6.25" cy={y} r="1.35" />
        <circle cx="11.75" cy={y} r="1.35" />
      </g>
    ))}
  </svg>
)

export const PlusIcon = () => (
  <Icon>
    <path d="M9 3.5v11M3.5 9h11" />
  </Icon>
)

export const ArrowUpIcon = () => (
  <Icon>
    <path d="M9 14.25V3.75M4.5 8.25 9 3.75l4.5 4.5" />
  </Icon>
)

export const ArrowDownIcon = () => (
  <Icon>
    <path d="M9 3.75v10.5M4.5 9.75l4.5 4.5 4.5-4.5" />
  </Icon>
)

export const CrossIcon = () => (
  <Icon>
    <path d="m4.75 4.75 8.5 8.5M13.25 4.75l-8.5 8.5" />
  </Icon>
)

export const DotsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
    {[3.5, 9, 14.5].map((x) => (
      <circle key={x} cx={x} cy="9" r="1.45" />
    ))}
  </svg>
)

export const ExportIcon = () => (
  <Icon>
    <path strokeWidth="1.6" d="M9 2.75v8M5.75 7.75 9 11l3.25-3.25M3 11.75v2.5c0 .55.45 1 1 1h10c.55 0 1-.45 1-1v-2.5" />
  </Icon>
)

export const ImportIcon = () => (
  <Icon>
    <path strokeWidth="1.6" d="M9 11V3M5.75 6 9 2.75 12.25 6M3 11.75v2.5c0 .55.45 1 1 1h10c.55 0 1-.45 1-1v-2.5" />
  </Icon>
)

export const ColumnIcon = ({ width }: { width: number }) => (
  <Icon>
    <rect strokeWidth="1.6" x={9 - width / 2} y="3" width={width} height="12" rx="2" />
  </Icon>
)

export const TrashIcon = () => (
  <Icon>
    <path
      strokeWidth="1.6"
      d="M3.25 5h11.5M7 5V3.6c0-.5.4-.85.85-.85h2.3c.45 0 .85.35.85.85V5M4.6 5l.6 8.7c.05.75.65 1.3 1.4 1.3h4.8c.75 0 1.35-.55 1.4-1.3l.6-8.7"
    />
  </Icon>
)

export const EyeIcon = () => (
  <Icon>
    <path strokeWidth="1.6" d="M1.75 9S4.25 4.25 9 4.25 16.25 9 16.25 9 13.75 13.75 9 13.75 1.75 9 1.75 9Z" />
    <circle className="pupil" strokeWidth="1.6" cx="9" cy="9" r="2" />
  </Icon>
)

export const CheckIcon = () => (
  <Icon>
    <path strokeWidth="2.1" d="m4 9.6 3.4 3.4L14 5.9" />
  </Icon>
)

export const CompletedIcon = () => (
  <Icon>
    <path d="m1.95 9.25 3.1 3.1 6-6.7M8.75 11.65l.7.7 6.6-6.7" />
  </Icon>
)
