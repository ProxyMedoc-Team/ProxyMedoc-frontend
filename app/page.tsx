import { KernelStatusCard } from "@/features/home/KernelStatusCard";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Yowyob Initializr</p>
        <h1>proxymedoc-frontend</h1>
        <p>Frontend Next.js aligné sur les standards Yowyob et prêt à consommer le Kernel.</p>
      </section>
      <KernelStatusCard />
    </main>
  );
}
