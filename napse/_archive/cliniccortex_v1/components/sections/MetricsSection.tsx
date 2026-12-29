'use client'

import { motion } from 'framer-motion'
import { CalendarCheck, Clock, TrendingUp, CalendarX2, Users, DollarSign } from 'lucide-react'

const metrics = [
  {
    icon: CalendarCheck,
    value: '847',
    label: 'Consultas agendadas',
    description: 'Número de conversas que viraram horário confirmado.',
  },
  {
    icon: Clock,
    value: '2m 34s',
    label: 'Tempo médio de resposta',
    description: 'Quanto tempo a clínica leva para atender uma intenção de agendamento.',
  },
  {
    icon: TrendingUp,
    value: '73%',
    label: 'Taxa de conversão',
    description: 'Percentual de contatos que evoluem para consulta marcada.',
  },
  {
    icon: CalendarX2,
    value: '12%',
    label: 'Ociosidade da agenda',
    description: 'Janelas vazias que poderiam ser preenchidas.',
  },
  {
    icon: Users,
    value: '8%',
    label: 'Intervenção humana',
    description: 'Quantidade de casos que precisaram ser assumidos pela equipe.',
  },
  {
    icon: DollarSign,
    value: 'R$ 42.5K',
    label: 'Receita potencial recuperada',
    description: 'Estimativa de valor associado aos agendamentos recuperados.',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: { duration: 0.5 }
  },
}

export default function MetricsSection() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Não medimos conversas.{' '}
            <span className="text-[#23D972]">Medimos operação.</span>
          </h2>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {metrics.map((metric) => (
            <motion.div
              key={metric.label}
              variants={itemVariants}
              className="glass-card rounded-2xl p-6 hover:border-[#23D972]/20 transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#23D972]/10 flex items-center justify-center group-hover:bg-[#23D972]/20 transition-colors">
                  <metric.icon className="w-6 h-6 text-[#23D972]" />
                </div>
              </div>
              
              <div className="mb-2">
                <span className="text-3xl font-bold text-[#23D972]">{metric.value}</span>
              </div>
              
              <h3 className="text-lg font-semibold mb-1">{metric.label}</h3>
              <p className="text-sm text-muted-foreground">{metric.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Disclaimer */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-center text-xs text-muted-foreground mt-8"
        >
          * Exemplo ilustrativo para demonstração.
        </motion.p>
      </div>
    </section>
  )
}
