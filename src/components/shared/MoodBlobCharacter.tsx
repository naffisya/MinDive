import Image from 'next/image';

type MoodBlobCharacterProps = {
  className?: string;
  alt?: string;
  priority?: boolean;
  variant?: 'calm' | 'happy' | 'joyful' | 'focused' | 'neutral' | 'tired' | 'anxious' | 'stressed' | 'drained';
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
