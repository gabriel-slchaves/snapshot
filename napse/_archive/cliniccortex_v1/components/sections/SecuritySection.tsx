'use client'

import { motion } from 'framer-motion'
import { Shield, Eye, FileCheck, Users, Lock, Settings, FileText } from 'lucide-react'

const securityFeatures = [
  { icon: Eye, label: 'Minimização de dados' },
  { icon: FileCheck, label: 'Registros auditáveis' },
  { icon: Settings, label: 'Controle de contexto' },
  { icon: Users, label: 'Escalonamento para humanos' },
  { icon: Shield, label: 'Delimitação de responsabilidade' },
  { icon: Lock, label: 'Acesso apenas às informações necessárias' },
  { icon: FileText, label: 'Configuração assistida das regras da clínica' },
]

export default function SecuritySection() {
  return (
    <section id="seguranca" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#23D972]/10 border border-[#23D972]/20 mb-6">
              <Shield className="w-4 h-4 text-[#23D972]" />
              <span className="text-sm font-medium text-[#23D972]">Segurança & Conformidade</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
              Inteligente por design.{' '}
              <span className="text-[#23D972]">Controlado por segurança.</span>
            </h2>

            <p className="mt-6 text-lg text-muted-foreground text-pretty">
              O ClinicCortex atua exclusivamente na esfera administrativa. Ele não realiza 
              diagnósticos, não sugere tratamentos e não substitui profissionais de saúde.
            </p>

            <p className="mt-4 text-muted-foreground">
              O agente foi pensado para operar com:
            </p>

            <div className="mt-6 grid sm:grid-cols-2 gap-3">
              {securityFeatures.map((feature, index) => (
                <motion.div
                  key={feature.label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="flex items-center gap-3 text-sm"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#23D972]/10 flex items-center justify-center shrink-0">
                    <feature.icon className="w-4 h-4 text-[#23D972]" />
                  </div>
                  <span>{feature.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Highlight Cards */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="space-y-6"
          >
            <div className="glass-card rounded-2xl p-6 border-[#23D972]/20 glow-green-subtle">
              <p className="text-lg font-medium leading-relaxed">
                {'"Todo ato operacional do agente deve deixar rastro: o que foi entendido, qual regra foi consultada, qual horário foi oferecido e qual ação foi executada."'}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <p className="text-sm text-muted-foreground leading-relaxed">
                O ClinicCortex é desenvolvido considerando boas práticas de privacidade, 
                segurança e conformidade para operações clínicas no Brasil.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
