'use client'

import { useMemo } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import { motion, AnimatePresence } from 'framer-motion'

interface CalendarDemoProps {
  showEvent: boolean
}

export default function CalendarDemo({ showEvent }: CalendarDemoProps) {
  const events = useMemo(() => {
    if (!showEvent) return []
    
    // Get next Thursday at 10:00
    const today = new Date()
    const dayOfWeek = today.getDay()
    const daysUntilThursday = (4 - dayOfWeek + 7) % 7 || 7
    const nextThursday = new Date(today)
    nextThursday.setDate(today.getDate() + daysUntilThursday)
    nextThursday.setHours(10, 0, 0, 0)
    
    const endTime = new Date(nextThursday)
    endTime.setMinutes(30)

    return [
      {
        title: 'Consulta Dermatologia',
        start: nextThursday,
        end: endTime,
        backgroundColor: '#23D972',
        borderColor: '#23D972',
        textColor: '#012611',
      }
    ]
  }, [showEvent])

  const initialDate = useMemo(() => {
    const today = new Date()
    const dayOfWeek = today.getDay()
    const daysUntilThursday = (4 - dayOfWeek + 7) % 7 || 7
    const nextThursday = new Date(today)
    nextThursday.setDate(today.getDate() + daysUntilThursday)
    return nextThursday
  }, [])

  return (
    <div className="glass-card rounded-2xl p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Google Calendar</h3>
        <AnimatePresence>
          {showEvent && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-xs px-2 py-1 bg-[#23D972]/10 text-[#23D972] rounded-full"
            >
              Evento criado
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      
      <div className="calendar-wrapper text-sm">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin]}
          initialView="timeGridDay"
          initialDate={initialDate}
          headerToolbar={{
            left: '',
            center: 'title',
            right: ''
          }}
          slotMinTime="08:00:00"
          slotMaxTime="18:00:00"
          height={300}
          events={events}
          allDaySlot={false}
          nowIndicator={false}
          slotDuration="00:30:00"
          locale="pt-br"
        />
      </div>
    </div>
  )
}
