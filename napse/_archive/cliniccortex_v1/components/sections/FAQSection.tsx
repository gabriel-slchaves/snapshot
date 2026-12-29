'use client'

import { motion } from 'framer-motion'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'

const faqs = [
  {
    question: 'O ClinicCortex já é um SaaS completo?',
    answer: 'A primeira versão é um MVP operacional focado em agendamento com IA e integração com Google Calendar. O produto está evoluindo para um SaaS completo de inteligência operacional para clínicas.',
  },
  {
    question: 'O agente substitui a recepção?',
    answer: 'Não. Ele reduz tarefas repetitivas e encaminha casos complexos para humanos. A recepção continua focada em acolhimento, exceções e atendimento de alto valor.',
  },
  {
    question: 'O agente responde perguntas médicas?',
    answer: 'Não. O ClinicCortex atua na esfera administrativa: agendamento, remarcação, confirmação, instruções e dúvidas operacionais.',
  },
  {
    question: 'Preciso trocar meu sistema atual?',
    answer: 'Na primeira fase, não. O MVP começa com integração ao Google Calendar e configuração assistida do contexto da clínica.',
  },
  {
    question: 'Como o agente aprende as regras da clínica?',
    answer: 'Através de uma base contextual configurada com informações administrativas, horários, profissionais, convênios, procedimentos, políticas e orientações da clínica.',
  },
  {
    question: 'O que acontece quando o agente não sabe responder?',
    answer: 'Ele escalona a conversa para atendimento humano, mantendo o histórico da interação.',
  },
  {
    question: 'Como a clínica mede o retorno?',
    answer: 'Por consultas agendadas, tempo de resposta, taxa de conversão, redução de intervenção humana e receita potencial recuperada.',
  },
]

export default function FAQSection() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
      
      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Perguntas <span className="text-[#23D972]">frequentes</span>
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="glass-card rounded-2xl p-6 lg:p-8"
        >
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="border-border/50">
                <AccordionTrigger className="text-left hover:no-underline hover:text-[#23D972] transition-colors py-5">
                  <span className="text-base font-medium">{faq.question}</span>
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-5">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  )
}
