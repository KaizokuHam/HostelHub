import { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import api from '../utils/api';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export default function CalendarView() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // For now fetch roughly a wider window
    api.get('/calendar')
      .then(res => {
        // Date objects are expected by Big Calendar
        const formattedEvents = res.map(e => ({
          ...e,
          start: new Date(e.start),
          end: new Date(e.end),
        }));
        setEvents(formattedEvents);
      })
      .catch(err => toast.error('Failed to load calendar events: ' + err.message))
      .finally(() => setLoading(false));
  }, []);

  const eventStyleGetter = (event) => {
    let backgroundColor = 'var(--primary)';
    
    if (event.type === 'PAYMENT') backgroundColor = 'var(--success)';
    else if (event.type === 'JOIN') backgroundColor = 'var(--info)';
    else if (event.type === 'LEAVE') backgroundColor = 'var(--danger)';
    else if (event.type === 'TIMELINE') backgroundColor = 'var(--warning)';

    return {
      style: {
        backgroundColor,
        borderRadius: '4px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block'
      }
    };
  };

  if (loading) return <LoadingSpinner text="Loading calendar..." />;

  return (
    <div className="animate-in" style={{ height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
      <div className="page-header" style={{ marginBottom: '1rem' }}>
        <div>
          <h1>Calendar</h1>
          <p className="page-header-subtitle">Hostel timeline, events, and payment history</p>
        </div>
      </div>
      
      <div className="card" style={{ flex: 1, padding: '1rem' }}>
        <Calendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '100%' }}
          eventPropGetter={eventStyleGetter}
          views={['month', 'week', 'day', 'agenda']}
          popup
        />
      </div>
    </div>
  );
}
