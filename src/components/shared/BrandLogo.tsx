import Image from 'next/image';

type BrandLogoProps = {
  className?: string;
  alt?: string;
};

export default function BrandLogo({
  className = 'h-10 w-10 object-contain',
  alt = '',
}: BrandLogoProps) {
  return (
    <Image
      src="/images/mindive-brand-logo.png"
      alt={alt}
      width={281}
      height={280}
      className={className}
    />
  );
}
