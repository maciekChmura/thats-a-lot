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
