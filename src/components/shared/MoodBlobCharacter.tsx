'use client';

import Image from 'next/image';

export type MoodCharacterVariant =
  | 'calm'
  | 'happy'
  | 'joyful'
  | 'focused'
  | 'neutral'
  | 'tired'
  | 'anxious'
  | 'stressed'
  | 'drained';

export const AVATAR_CHARACTER_OPTIONS: readonly {
  variant: MoodCharacterVariant;
  label: string;
  tile: string;
}[] = [
  { variant: 'calm', label: 'Tenang', tile: 'bg-[#F0E8FF]' },
  { variant: 'happy', label: 'Senang', tile: 'bg-[#FFF0C7]' },
  { variant: 'joyful', label: 'Gembira', tile: 'bg-[#FFF0C7]' },
  { variant: 'focused', label: 'Fokus', tile: 'bg-[#E9DEFF]' },
  { variant: 'neutral', label: 'Biasa saja', tile: 'bg-[#F7F8FA]' },
  { variant: 'tired', label: 'Lelah', tile: 'bg-[#EAF1FF]' },
  { variant: 'anxious', label: 'Cemas', tile: 'bg-[#FFECE3]' },
  { variant: 'stressed', label: 'Stres', tile: 'bg-[#FFECE3]' },
  { variant: 'drained', label: 'Terkuras', tile: 'bg-[#EAF1FF]' },
];

export function resolveAvatarCharacter(value?: string | null): MoodCharacterVariant {
  const found = AVATAR_CHARACTER_OPTIONS.find((item) => item.variant === value);
  return found ? found.variant : 'calm';
}

type MoodBlobCharacterProps = {
  className?: string;
  alt?: string;
  priority?: boolean;
  variant?: MoodCharacterVariant;
};

export default function MoodBlobCharacter({
  className = 'h-10 w-10 object-contain',
  alt = '',
  priority = false,
  variant = 'calm',
}: MoodBlobCharacterProps) {
  const assets = {
    calm: { src: '/images/mood-blob-calm.png', width: 431, height: 369 },
    happy: { src: '/images/mood-blob-happy.png', width: 591, height: 527 },
    joyful: { src: '/images/mood-blob-joyful.png', width: 447, height: 399 },
    focused: { src: '/images/mood-blob-focused.png', width: 579, height: 506 },
    neutral: { src: '/images/mood-blob-neutral.png', width: 565, height: 481 },
    tired: { src: '/images/mood-blob-tired.png', width: 741, height: 500 },
    anxious: { src: '/images/mood-blob-anxious.png', width: 503, height: 506 },
    stressed: { src: '/images/mood-blob-stressed.png', width: 436, height: 442 },
    drained: { src: '/images/mood-blob-drained.png', width: 621, height: 532 },
  } as const;
  const asset = assets[variant];

  return (
    <Image
      src={asset.src}
      alt={alt}
      width={asset.width}
      height={asset.height}
      priority={priority}
      className={className}
    />
  );
}

export function AvatarCharacterPicker({
  value,
  onChange,
  compact = false,
}: {
  value: MoodCharacterVariant;
  onChange: (next: MoodCharacterVariant) => void;
  compact?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih karakter profil"
      className={`grid grid-cols-3 gap-2 ${compact ? 'sm:gap-2' : 'sm:grid-cols-5 sm:gap-2.5'}`}
    >
      {AVATAR_CHARACTER_OPTIONS.map((option) => {
        const selected = value === option.variant;
        return (
          <button
            key={option.variant}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.variant)}
            className={`relative flex flex-col items-center justify-center rounded-2xl border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F319C] ${
              compact ? 'p-2' : 'p-2.5'
            } ${option.tile} ${
              selected
                ? 'border-[#4F319C] shadow-[0_6px_16px_rgba(79,49,156,0.14)]'
                : 'border-transparent hover:border-[#C4B5FD]'
            }`}
          >
            {selected && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[#4F319C] text-[9px] font-bold text-white"
              >
                ✓
              </span>
            )}
            <MoodBlobCharacter
              variant={option.variant}
              alt=""
              className={compact ? 'h-10 w-10 object-contain' : 'h-12 w-12 object-contain'}
            />
            <span
              className={`mt-1 text-center font-semibold ${
                compact ? 'text-[10px]' : 'text-[11px]'
              } ${selected ? 'text-[#21005E]' : 'text-[#334155]'}`}
            >
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
