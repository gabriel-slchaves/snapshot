import Navbar from '@/components/layout/Navbar'
import HeroSection from '@/components/sections/HeroSection'
import ProblemSection from '@/components/sections/ProblemSection'
import ValuePropositionSection from '@/components/sections/ValuePropositionSection'
import HowItWorksSection from '@/components/sections/HowItWorksSection'
import MVPSection from '@/components/sections/MVPSection'
import ProductDemoSection from '@/components/sections/ProductDemoSection'
import ComparisonSection from '@/components/sections/ComparisonSection'
import SecuritySection from '@/components/sections/SecuritySection'
import RoadmapSection from '@/components/sections/RoadmapSection'
import MetricsSection from '@/components/sections/MetricsSection'
import FounderProgramSection from '@/components/sections/FounderProgramSection'
import FAQSection from '@/components/sections/FAQSection'
import FinalCTASection from '@/components/sections/FinalCTASection'
import Footer from '@/components/layout/Footer'

export default function Home() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <HeroSection />
      <ProblemSection />
      <ValuePropositionSection />
      <HowItWorksSection />
      <MVPSection />
      <ProductDemoSection />
      <ComparisonSection />
      <SecuritySection />
      <RoadmapSection />
      <MetricsSection />
      <FounderProgramSection />
      <FAQSection />
      <FinalCTASection />
      <Footer />
    </main>
  )
}
