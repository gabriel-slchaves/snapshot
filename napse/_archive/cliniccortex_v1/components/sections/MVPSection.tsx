'use client'

import { motion } from 'framer-motion'
import { 
  Bot, 
  Calendar, 
  Database, 
  RefreshCw, 
  CheckCircle2, 
  Users, 
  FileText, 
  Wrench 
} from 'lucide-react'

const features = [
  {
    icon: Bot,
    title: 'Agendamento via IA',
    description: 'O agente conduz o paciente até um horário disponível.',
  },
  {
    icon: Calendar,
    title: 'Integração com Google Calendar',
    description: 'Criação e consulta de eventos diretamente na agenda da clínica.',
  },
  {
    icon: Database,
    title: 'RAG contextual da clínica',
    description: 'O agente consulta regras, convênios, profissionais, horários, preparos e políticas administrativas.',
  },
  {
    icon: RefreshCw,
    title: 'Remarcação assistida',
    description: 'Fluxos controlados para alteração de horários.',
  },
  {
    icon: CheckCircle2,
    title: 'Confirmação automática',
    description: 'Envio de confirmação e instruções ao paciente.',
  },
  {
    icon: Users,
    title: 'Escalonamento humano',
    description: 'Casos fora da regra são encaminhados para a equipe.',
  },
  {
    icon: FileText,
    title: 'Histórico operacional',
    description: 'Cada interação gera registro para acompanhamento e melhoria contínua.',
  },
  {
    icon: Wrench,
    title: 'Implantação assistida',
    description: 'A configuração inicial é feita junto com a clínica para garantir precisão e segurança.',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.4 }
  },
}

export default function MVPSection() {
  return (
    <section id="mvp" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-mesh opacity-30" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#23D972]/10 border border-[#23D972]/20 mb-6">
            <span className="w-2 h-2 rounded-full bg-[#23D972] animate-pulse" />
            <span className="text-sm font-medium text-[#23D972]">MVP Operacional</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            O primeiro módulo do CortexOS{' '}
            <span className="text-[#23D972]">começa pela agenda.</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground text-pretty">
            A agenda é o ponto de entrada ideal porque conecta demanda, conversão, 
            capacidade operacional e receita.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              className="glass-card rounded-2xl p-6 hover:border-[#23D972]/20 transition-all group hover:-translate-y-1"
            >
              <div className="w-12 h-12 rounded-xl bg-[#23D972]/10 flex items-center justify-center mb-4 group-hover:bg-[#23D972]/20 transition-colors">
                <feature.icon className="w-6 h-6 text-[#23D972]" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
