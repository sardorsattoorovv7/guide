export function Brand({ src = '/images/gosilk-logo.svg', compact = false, href = '#home' }: { src?: string; compact?: boolean; href?: string }) {
  return <a className={`brand real-brand ${compact ? 'brand-small' : ''}`} href={href} aria-label="GoSilk Travel — Tour agency by Anvar"><img className="brand-image" src={src} alt="GoSilk Travel — Tour agency by Anvar" width={248} height={60}/></a>;
}
