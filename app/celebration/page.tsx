import CelebrationVideo from '../../components/CelebrationVideo'
import ThemeToggle from '../../components/ThemeToggle'

export default function CelebrationPage() {
  return <main className="grid min-h-dvh place-content-center bg-ink px-3 text-center">
    <div className="absolute top-4 right-4"><ThemeToggle /></div>
    <a className="inline-flex min-h-11 items-center justify-center font-display text-xl font-bold text-strong" href="/">
      <img src="/logo.svg" alt="" width={36} height={36} className="mr-2.5" />Oya<span className="text-gold">27</span>
    </a>
    <CelebrationVideo autoOpen />
  </main>
}
