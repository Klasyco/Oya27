import CelebrationVideo from '../../components/CelebrationVideo'

export default function CelebrationPage() {
  return <main className="grid min-h-dvh place-content-center bg-ink text-center">
    <a className="font-display text-xl font-bold text-white" href="/">Oya<span className="text-gold">27</span></a>
    <CelebrationVideo autoOpen />
  </main>
}
