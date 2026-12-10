import playIcon from '@/assets/logo-play.svg'

/** Logo (Figma › Components › Logo) : carré bleu 32 px + triangle « play » + nom en Inter Bold 18. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-primary">
        <img src={playIcon} alt="" width={14} height={14} />
      </span>
      <span className="text-[18px] font-bold leading-6 text-text">E-reunion</span>
    </span>
  )
}
