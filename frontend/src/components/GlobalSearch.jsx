import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function GlobalSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const search = async () => {
      if (!query.trim() || query.length < 2) {
        setResults(null);
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/search?q=${encodeURIComponent(query)}`);
        setResults(res);
        setIsOpen(true);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(search, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  const handleSelect = (item, type) => {
    setIsOpen(false);
    setQuery('');
    if (type === 'student') navigate(`/students/${item.id}/edit`);
    if (type === 'room') navigate(`/rooms/${item.id}`);
    if (type === 'fee') {
      // fees goes to fee page?
      navigate('/fees');
    }
  };

  return (
    <div ref={searchRef} style={{ position: 'relative', flex: 1, maxWidth: '400px', marginLeft: '1rem' }}>
      <input 
        type="text" 
        className="form-control" 
        placeholder="Search students, rooms, receipts..." 
        value={query}
        onChange={e => {
          setQuery(e.target.value);
          if (e.target.value.length > 1) setIsOpen(true);
        }}
        onFocus={() => {
          if (query.length > 1 && results) setIsOpen(true);
        }}
        style={{ width: '100%' }}
      />
      {loading && <span style={{ position: 'absolute', right: '10px', top: '10px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>Searching...</span>}

      {isOpen && results && (
        <div className="card" style={{ 
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 1000, 
          maxHeight: '400px', overflowY: 'auto', marginTop: '4px', padding: '0.5rem' 
        }}>
          {results.students?.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Students</div>
              {results.students.map(s => (
                <div key={s.id} onClick={() => handleSelect(s, 'student')} style={{ padding: '0.5rem', cursor: 'pointer', borderRadius: '4px' }} className="search-result-item">
                  <div style={{ fontWeight: 'bold' }}>{s.name}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {s.mobile} • {s.room ? `Room ${s.room.roomNumber}` : 'No Room'}
                  </div>
                </div>
              ))}
            </div>
          )}
          {results.rooms?.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Rooms</div>
              {results.rooms.map(r => (
                <div key={r.id} onClick={() => handleSelect(r, 'room')} style={{ padding: '0.5rem', cursor: 'pointer', borderRadius: '4px' }} className="search-result-item">
                  <div style={{ fontWeight: 'bold' }}>Room {r.roomNumber}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {r.roomName || 'No Name'}
                  </div>
                </div>
              ))}
            </div>
          )}
          {results.receipts?.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Payments</div>
              {results.receipts.map(p => (
                <div key={p.id} onClick={() => handleSelect(p, 'fee')} style={{ padding: '0.5rem', cursor: 'pointer', borderRadius: '4px' }} className="search-result-item">
                  <div style={{ fontWeight: 'bold' }}>{p.receiptNumber}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    ₹{p.amount} • {p.monthlyFee?.studentName}
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {(results.students?.length === 0 && results.rooms?.length === 0 && results.receipts?.length === 0) && (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>No results found</div>
          )}
        </div>
      )}
    </div>
  );
}
