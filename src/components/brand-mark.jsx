import { cn } from '@/utils/cn'

export function BrandMark({ className, size = 'md', showWordmark = true, wordmarkClassName }) {
  const boxSizes = {
    sm: 'h-7 w-7 rounded-lg',
    md: 'h-8 w-8 rounded-lg',
    lg: 'h-9 w-9 rounded-xl',
  }

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex items-center justify-center bg-[#2563EB] text-white shadow-xs shrink-0',
          boxSizes[size] || boxSizes.md
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]'}
        >
          <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        </svg>
      </span>
      {showWordmark && (
        <span
          className={cn(
            'text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100',
            wordmarkClassName
          )}
        >
          NimbusVault
        </span>
      )}
    </span>
  )
}

export function FolderIllustration({ className, accent = 'slate' }) {
  const palette = {
    blue: {
      back: '#93C5FD',
      tab: '#60A5FA',
      front: '#DBEAFE',
      stroke: '#93C5FD',
    },
    slate: {
      back: '#CBD5E1',
      tab: '#94A3B8',
      front: '#E2E8F0',
      stroke: '#CBD5E1',
    },
    amber: {
      back: '#FDE68A',
      tab: '#FCD34D',
      front: '#FEF3C7',
      stroke: '#FCD34D',
    },
    emerald: {
      back: '#A7F3D0',
      tab: '#6EE7B7',
      front: '#D1FAE5',
      stroke: '#6EE7B7',
    },
  }
  const c = palette[accent] || palette.slate

  return (
    <svg
      viewBox="0 0 88 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('w-20 h-16 drop-shadow-xs', className)}
    >
      {/* Back folder tab */}
      <path
        d="M8 14C8 10.6863 10.6863 8 14 8H31.5147C33.106 8 34.6321 8.63214 35.7574 9.75736L40 14H74C77.3137 14 80 16.6863 80 20V52C80 55.3137 77.3137 58 74 58H14C10.6863 58 8 55.3137 8 52V14Z"
        fill={c.tab}
      />
      {/* Subtle inner sheet */}
      <rect x="14" y="17" width="60" height="32" rx="4" fill="#FFFFFF" fillOpacity="0.85" />
      {/* Front folder flap */}
      <path
        d="M6 25C6 21.6863 8.68629 19 12 19H76C79.3137 19 82 21.6863 82 25V53C82 56.866 78.866 60 75 60H13C9.13401 60 6 56.866 6 53V25Z"
        fill={c.front}
        stroke={c.stroke}
        strokeWidth="1"
      />
      {/* Top highlight edge */}
      <path
        d="M12 19.75H76C78.8995 19.75 81.25 22.1005 81.25 25"
        stroke="#FFFFFF"
        strokeOpacity="0.7"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
