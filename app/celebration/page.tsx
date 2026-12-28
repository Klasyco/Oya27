import CelebrationVideo from '../../components/CelebrationVideo'

export default function CelebrationPage() {
  return <main className="grid min-h-dvh place-content-center bg-ink text-center">
    <a className="inline-flex items-center justify-center font-display text-xl font-bold text-white" href="/">
      <img src="/logo.svg" alt="" width={36} height={36} className="mr-2.5" />Oya<span className="text-gold">27</span>
    </a>
    <CelebrationVideo autoOpen />
  </main>
}
